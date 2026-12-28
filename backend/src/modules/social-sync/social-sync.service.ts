import {
  Injectable,
  Logger,
  OnModuleInit,
  OnModuleDestroy,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import {
  User,
  SocialHandle,
  Follow,
  ProfileLike,
  ProfileMedia,
} from '../../entities';
import { serializeCreatorProfile } from '../../common/profile.serializer';

export interface PlatformSyncResult {
  platform: string;
  handle: string;
  synced: boolean;
  followersCount: number;
  followingCount: number;
  likesCount: number;
  postsCount?: number;
  viewsCount?: number;
  reason?: string;
}

@Injectable()
export class SocialSyncService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(SocialSyncService.name);
  private syncTimer: NodeJS.Timeout | null = null;
  private readonly inFlightUsers = new Map<
    string,
    Promise<{
      results: PlatformSyncResult[];
      profile: ReturnType<typeof serializeCreatorProfile> | null;
    }>
  >();

  constructor(
    @InjectRepository(User) private readonly userRepo: Repository<User>,
    @InjectRepository(SocialHandle)
    private readonly socialRepo: Repository<SocialHandle>,
    @InjectRepository(Follow) private readonly followRepo: Repository<Follow>,
    @InjectRepository(ProfileLike)
    private readonly profileLikeRepo: Repository<ProfileLike>,
    @InjectRepository(ProfileMedia)
    private readonly mediaRepo: Repository<ProfileMedia>,
    private readonly configService: ConfigService,
  ) {}

  onModuleInit() {
    const intervalMs =
      Number(this.configService.get<string>('SOCIAL_SYNC_INTERVAL_MS')) ||
      6 * 60 * 60 * 1000; // Default: every 6 hours

    this.syncTimer = setInterval(() => {
      this.syncAllActiveCreators().catch((err) =>
        this.logger.warn(`Scheduled social sync failed: ${err?.message || err}`),
      );
    }, intervalMs);

    this.logger.log(
      `Automatic social sync scheduler active (interval: ${Math.round(intervalMs / 60000)} min)`,
    );
  }

  onModuleDestroy() {
    if (this.syncTimer) {
      clearInterval(this.syncTimer);
      this.syncTimer = null;
    }
  }

  /**
   * Automatically syncs a user's linked handles if any handle hasn't been synced
   * in the last 15 minutes (non-blocking background refresh).
   */
  triggerBackgroundSyncIfStale(userId: string, handles: SocialHandle[]) {
    if (!handles?.length || this.inFlightUsers.has(userId)) return;
    const staleMs = 15 * 60 * 1000;
    const now = Date.now();
    const needsSync = handles.some(
      (h) =>
        ['youtube', 'instagram', 'facebook'].includes(
          h.platform.toLowerCase(),
        ) &&
        (!h.syncedAt || now - new Date(h.syncedAt).getTime() > staleMs),
    );
    if (!needsSync) return;

    this.syncUserSocials(userId).catch((err) =>
      this.logger.warn(
        `Background sync error for ${userId}: ${err?.message || err}`,
      ),
    );
  }

  async syncAllActiveCreators(): Promise<void> {
    const users = await this.userRepo.find({
      where: { isActive: true },
      select: ['id'],
    });
    for (const u of users) {
      await this.syncUserSocials(u.id);
    }
  }

  /**
   * Fetches real-time counts from YouTube Data API v3, Meta Instagram/Facebook
   * Graph APIs (or RapidAPI if configured), updates social_handles, and
   * recalculates the user's exact Followers, Following, and Likes counts.
   */
  async syncUserSocials(
    userId: string,
    oauthTokens?: { instagramToken?: string; facebookToken?: string },
  ): Promise<{
    results: PlatformSyncResult[];
    profile: ReturnType<typeof serializeCreatorProfile> | null;
  }> {
    const existingPromise = this.inFlightUsers.get(userId);
    if (existingPromise) {
      return existingPromise;
    }

    const work = this._runSyncUserSocials(userId, oauthTokens);
    this.inFlightUsers.set(userId, work);
    try {
      return await work;
    } finally {
      this.inFlightUsers.delete(userId);
    }
  }

  private async _runSyncUserSocials(
    userId: string,
    oauthTokens?: { instagramToken?: string; facebookToken?: string },
  ): Promise<{
    results: PlatformSyncResult[];
    profile: ReturnType<typeof serializeCreatorProfile> | null;
  }> {
    const results: PlatformSyncResult[] = [];
    let externalFollowing = 0;
    let externalLikes = 0;

    const handles = await this.socialRepo.find({ where: { userId } });

    for (const sh of handles) {
      const platform = sh.platform.toLowerCase();
      let res: PlatformSyncResult | null = null;

      if (platform === 'youtube') {
        res = await this.fetchYouTubeStats(sh.handle, sh.url);
      } else if (platform === 'instagram') {
        res = await this.fetchInstagramStats(
          sh.handle,
          sh.url,
          oauthTokens?.instagramToken,
        );
      } else if (platform === 'facebook') {
        res = await this.fetchFacebookStats(
          sh.handle,
          sh.url,
          oauthTokens?.facebookToken,
        );
      }

      if (res) {
        results.push(res);
        if (res.synced) {
          sh.exactCount = res.followersCount;
          sh.exactFollowing = res.followingCount;
          sh.exactLikes = res.likesCount;
          sh.exactPosts = res.postsCount ?? 0;
          sh.exactViews = res.viewsCount ?? 0;
          sh.syncedAt = new Date();
          await this.socialRepo.save(sh);
          externalFollowing += res.followingCount;
          externalLikes += res.likesCount;
        }
      }
    }

    await this.recalculateUserRealCounts(
      userId,
      externalFollowing,
      externalLikes,
    );

    const updatedUser = await this.loadFullUser(userId);
    return {
      results,
      profile: updatedUser ? serializeCreatorProfile(updatedUser) : null,
    };
  }

  /**
   * Recomputes exact real counts from DB relationships + synced social handles.
   */
  async recalculateUserRealCounts(
    userId: string,
    extraExternalFollowing = 0,
    extraExternalLikes = 0,
  ): Promise<void> {
    const [inAppFollowers, inAppFollowing, inAppProfileLikes, handles, media] =
      await Promise.all([
        this.followRepo.count({ where: { followingId: userId, status: 'accepted' } }),
        this.followRepo.count({ where: { followerId: userId, status: 'accepted' } }),
        this.profileLikeRepo.count({ where: { targetProfileId: userId } }),
        this.socialRepo.find({ where: { userId } }),
        this.mediaRepo.find({ where: { userId } }),
      ]);

    const externalFollowers = handles
      .filter((h) => !['whatsapp', 'website'].includes(h.platform.toLowerCase()))
      .reduce((sum, h) => sum + Number(h.exactCount || 0), 0);

    const mediaLikes = media.reduce(
      (sum, m) => sum + Number(m.exactLikes || 0),
      0,
    );

    const persistedExternalFollowing = handles
      .filter((h) => !['youtube', 'whatsapp', 'website'].includes(h.platform.toLowerCase()))
      .reduce((sum, h) => sum + Number(h.exactFollowing || 0), 0);

    const persistedExternalLikes = handles.reduce(
      (sum, h) => sum + Number(h.exactLikes || 0),
      0,
    );

    const totalFollowers = inAppFollowers + externalFollowers;
    const totalFollowing =
      inAppFollowing + Math.max(extraExternalFollowing, persistedExternalFollowing);
    const totalLikes =
      inAppProfileLikes + mediaLikes + Math.max(extraExternalLikes, persistedExternalLikes);

    await this.userRepo.update(
      { id: userId },
      {
        followersCount: totalFollowers,
        followingCount: totalFollowing,
        likesCount: totalLikes,
      },
    );
  }

  // ── Platform Fetchers (Real APIs Only) ────────────────────────────────────

  private parseCompactCount(raw: string): number {
    const cleaned = raw.replace(/,/g, '').trim().toUpperCase();
    const match = cleaned.match(/^([0-9]+(?:\.[0-9]+)?)\s*([KMB])?$/);
    if (!match) return 0;
    const base = parseFloat(match[1]);
    const suffix = match[2];
    if (suffix === 'K') return Math.round(base * 1_000);
    if (suffix === 'M') return Math.round(base * 1_000_000);
    if (suffix === 'B') return Math.round(base * 1_000_000_000);
    return Math.round(base);
  }

  private async fetchYouTubeStats(
    handle: string,
    url: string,
  ): Promise<PlatformSyncResult> {
    const raw = (url || handle || '').trim();
    const withoutQuery = raw.split('?')[0].split('#')[0].replace(/\/+$/, '');

    const channelIdMatch = withoutQuery.match(/youtube\.com\/channel\/(UC[\w-]+)/i);
    const handleMatch = withoutQuery.match(/@([\w.-]+)/);
    const fallbackClean = handle
      .split('?')[0]
      .replace(/^https?:\/\/(www\.)?youtube\.com\//i, '')
      .replace(/^@/, '')
      .replace(/\/+$/, '')
      .trim();

    let queryParam = '';
    let publicUrl = '';

    if (channelIdMatch) {
      queryParam = `id=${encodeURIComponent(channelIdMatch[1])}`;
      publicUrl = `https://www.youtube.com/channel/${channelIdMatch[1]}/about?hl=en`;
    } else if (handleMatch) {
      queryParam = `forHandle=${encodeURIComponent('@' + handleMatch[1])}`;
      publicUrl = `https://www.youtube.com/@${handleMatch[1]}/about?hl=en`;
    } else if (fallbackClean) {
      queryParam = `forHandle=${encodeURIComponent('@' + fallbackClean)}`;
      publicUrl = `https://www.youtube.com/@${fallbackClean}/about?hl=en`;
    } else {
      return {
        platform: 'youtube',
        handle,
        synced: false,
        followersCount: 0,
        followingCount: 0,
        likesCount: 0,
        reason: 'Invalid YouTube handle or URL',
      };
    }

    // 1. Prefer official YouTube Data API v3 if YOUTUBE_API_KEY is configured
    const apiKey = this.configService.get<string>('YOUTUBE_API_KEY')?.trim();
    if (apiKey) {
      try {
        const endpoint = `https://www.googleapis.com/youtube/v3/channels?part=statistics,contentDetails&${queryParam}&key=${encodeURIComponent(apiKey)}`;
        const res = await fetch(endpoint);
        if (res.ok) {
          const json = (await res.json()) as {
            items?: Array<{
              statistics?: {
                subscriberCount?: string;
                viewCount?: string;
                videoCount?: string;
              };
              contentDetails?: {
                relatedPlaylists?: { uploads?: string };
              };
            }>;
          };
          const channel = json.items?.[0];
          const stats = channel?.statistics;
          if (stats && stats.subscriberCount !== undefined) {
            let recentVideoLikes = 0;
            const uploadsId = channel?.contentDetails?.relatedPlaylists?.uploads;
            if (uploadsId) {
              try {
                const plRes = await fetch(
                  `https://www.googleapis.com/youtube/v3/playlistItems?part=contentDetails&playlistId=${encodeURIComponent(uploadsId)}&maxResults=10&key=${encodeURIComponent(apiKey)}`,
                );
                if (plRes.ok) {
                  const plJson = (await plRes.json()) as {
                    items?: Array<{ contentDetails?: { videoId?: string } }>;
                  };
                  const videoIds = (plJson.items || [])
                    .map((i) => i.contentDetails?.videoId)
                    .filter(Boolean)
                    .join(',');
                  if (videoIds) {
                    const vRes = await fetch(
                      `https://www.googleapis.com/youtube/v3/videos?part=statistics&id=${encodeURIComponent(videoIds)}&key=${encodeURIComponent(apiKey)}`,
                    );
                    if (vRes.ok) {
                      const vJson = (await vRes.json()) as {
                        items?: Array<{ statistics?: { likeCount?: string } }>;
                      };
                      recentVideoLikes = (vJson.items || []).reduce(
                        (sum, v) => sum + Number(v.statistics?.likeCount || 0),
                        0,
                      );
                    }
                  }
                }
              } catch (_) {}
            }

            return {
              platform: 'youtube',
              handle,
              synced: true,
              followersCount: Number(stats.subscriberCount || 0),
              followingCount: 0,
              likesCount: recentVideoLikes,
              postsCount: Number(stats.videoCount || 0),
              viewsCount: Number(stats.viewCount || 0),
            };
          }
        }
      } catch (err: any) {
        this.logger.warn(
          `YouTube Data API call failed, falling back to public channel metadata: ${err?.message || err}`,
        );
      }
    }

    // 2. Real-time public YouTube channel /about page metadata fallback
    try {
      const res = await fetch(publicUrl, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
          'Accept-Language': 'en-US,en;q=0.9',
        },
      });
      if (!res.ok) {
        return {
          platform: 'youtube',
          handle,
          synced: false,
          followersCount: 0,
          followingCount: 0,
          likesCount: 0,
          reason: `YouTube public page HTTP ${res.status}`,
        };
      }

      const html = await res.text();
      const subJsonMatch = html.match(
        /"subscriberCountText"\s*:\s*"([0-9]+(?:[.,][0-9]+)?\s*[KMB]?)\s+subscribers?"/i,
      );
      const vidJsonMatch = html.match(
        /"videoCountText"\s*:\s*"([0-9]+(?:[.,][0-9]+)?\s*[KMB]?)\s+videos?"/i,
      );
      const viewJsonMatch = html.match(
        /"viewCountText"\s*:\s*"([0-9]+(?:[.,][0-9]+)?\s*[KMB]?)\s+views?"/i,
      );

      const subMatch =
        subJsonMatch ||
        html.match(/([0-9]+(?:[.,][0-9]+)?\s*[KMB]?)\s+subscribers?/i);
      const vidMatch =
        vidJsonMatch ||
        html.match(/([0-9]+(?:[.,][0-9]+)?\s*[KMB]?)\s+videos?/i);
      const viewMatch =
        viewJsonMatch ||
        html.match(/([0-9]+(?:[.,][0-9]+)?\s*[KMB]?)\s+views?/i);

      if (!subMatch && !vidMatch && !viewMatch) {
        return {
          platform: 'youtube',
          handle,
          synced: false,
          followersCount: 0,
          followingCount: 0,
          likesCount: 0,
          reason: 'Channel stats not publicly visible on YouTube',
        };
      }

      return {
        platform: 'youtube',
        handle,
        synced: true,
        followersCount: subMatch ? this.parseCompactCount(subMatch[1]) : 0,
        followingCount: 0,
        likesCount: 0,
        postsCount: vidMatch ? this.parseCompactCount(vidMatch[1]) : 0,
        viewsCount: viewMatch ? this.parseCompactCount(viewMatch[1]) : 0,
      };
    } catch (err: any) {
      return {
        platform: 'youtube',
        handle,
        synced: false,
        followersCount: 0,
        followingCount: 0,
        likesCount: 0,
        reason: err?.message || 'YouTube fetch failed',
      };
    }
  }

  private async fetchInstagramStats(
    handle: string,
    url: string,
    userOAuthToken?: string,
  ): Promise<PlatformSyncResult> {
    const cleanHandle = this.extractHandle(handle, url, 'instagram.com');
    const igToken =
      userOAuthToken ||
      this.configService.get<string>('INSTAGRAM_ACCESS_TOKEN')?.trim();
    const igAccountId = this.configService
      .get<string>('INSTAGRAM_BUSINESS_ACCOUNT_ID')
      ?.trim();

    // 1. Official Meta Instagram Graph API (Business Discovery or direct IG account)
    if (igToken && igAccountId && cleanHandle) {
      try {
        const endpoint =
          `https://graph.facebook.com/v21.0/${encodeURIComponent(igAccountId)}` +
          `?fields=business_discovery.username(${encodeURIComponent(cleanHandle)}){followers_count,follows_count,media{like_count}}` +
          `&access_token=${encodeURIComponent(igToken)}`;
        const res = await fetch(endpoint);
        if (res.ok) {
          const json = (await res.json()) as {
            business_discovery?: {
              followers_count?: number;
              follows_count?: number;
              media?: { data?: Array<{ like_count?: number }> };
            };
          };
          const bd = json.business_discovery;
          if (bd) {
            const recentLikes = (bd.media?.data || []).reduce(
              (sum, m) => sum + Number(m.like_count || 0),
              0,
            );
            return {
              platform: 'instagram',
              handle,
              synced: true,
              followersCount: Number(bd.followers_count || 0),
              followingCount: Number(bd.follows_count || 0),
              likesCount: recentLikes,
            };
          }
        }
      } catch (err: any) {
        this.logger.warn(`Instagram Graph API failed: ${err?.message}`);
      }
    }

    // 2. Optional RapidAPI Instagram Creator Stats fallback
    const rapidKey = this.configService.get<string>('RAPIDAPI_KEY')?.trim();
    const rapidHost = this.configService
      .get<string>('RAPIDAPI_INSTAGRAM_HOST')
      ?.trim();
    if (rapidKey && rapidHost && cleanHandle) {
      try {
        const endpoint = `https://${rapidHost}/v1/info?username_or_id_or_url=${encodeURIComponent(cleanHandle)}`;
        const res = await fetch(endpoint, {
          headers: {
            'x-rapidapi-key': rapidKey,
            'x-rapidapi-host': rapidHost,
          },
        });
        if (res.ok) {
          const json = (await res.json()) as {
            data?: { follower_count?: number; following_count?: number };
          };
          if (json.data) {
            return {
              platform: 'instagram',
              handle,
              synced: true,
              followersCount: Number(json.data.follower_count || 0),
              followingCount: Number(json.data.following_count || 0),
              likesCount: 0,
            };
          }
        }
      } catch (err: any) {
        this.logger.warn(`RapidAPI Instagram failed: ${err?.message}`);
      }
    }

    return {
      platform: 'instagram',
      handle,
      synced: false,
      followersCount: 0,
      followingCount: 0,
      likesCount: 0,
      reason:
        'Configure INSTAGRAM_ACCESS_TOKEN + INSTAGRAM_BUSINESS_ACCOUNT_ID (or RAPIDAPI_KEY) in backend .env',
    };
  }

  private async fetchFacebookStats(
    handle: string,
    url: string,
    userOAuthToken?: string,
  ): Promise<PlatformSyncResult> {
    const cleanHandle = this.extractHandle(handle, url, 'facebook.com');
    const fbToken =
      userOAuthToken ||
      this.configService.get<string>('FACEBOOK_ACCESS_TOKEN')?.trim();

    if (!fbToken || !cleanHandle) {
      return {
        platform: 'facebook',
        handle,
        synced: false,
        followersCount: 0,
        followingCount: 0,
        likesCount: 0,
        reason: 'FACEBOOK_ACCESS_TOKEN not configured in backend .env',
      };
    }

    try {
      const endpoint =
        `https://graph.facebook.com/v21.0/${encodeURIComponent(cleanHandle)}` +
        `?fields=followers_count,fan_count&access_token=${encodeURIComponent(fbToken)}`;
      const res = await fetch(endpoint);
      if (!res.ok) {
        return {
          platform: 'facebook',
          handle,
          synced: false,
          followersCount: 0,
          followingCount: 0,
          likesCount: 0,
          reason: `Facebook Graph API HTTP ${res.status}`,
        };
      }
      const json = (await res.json()) as {
        followers_count?: number;
        fan_count?: number;
      };
      return {
        platform: 'facebook',
        handle,
        synced: true,
        followersCount: Number(json.followers_count || json.fan_count || 0),
        followingCount: 0,
        likesCount: Number(json.fan_count || 0),
      };
    } catch (err: any) {
      return {
        platform: 'facebook',
        handle,
        synced: false,
        followersCount: 0,
        followingCount: 0,
        likesCount: 0,
        reason: err?.message || 'Facebook fetch failed',
      };
    }
  }

  private extractHandle(handle: string, url: string, domain: string): string {
    const raw = (url || handle || '').trim();
    const domainRegex = new RegExp(`${domain}/([^/?#]+)`, 'i');
    const match = raw.match(domainRegex);
    if (match?.[1]) return match[1].replace(/^@/, '').trim();
    return handle.replace(/^@/, '').trim();
  }

  private async loadFullUser(userId: string): Promise<User | null> {
    return this.userRepo.findOne({
      where: { id: userId },
      relations: ['socialHandles', 'links', 'attachments', 'mediaItems'],
    });
  }
}
