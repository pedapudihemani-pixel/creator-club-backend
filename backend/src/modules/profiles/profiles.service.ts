import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import {
  User,
  SocialHandle,
  ProfileLink,
  ProfileAttachment,
  ProfileMedia,
  Follow,
  ProfileLike,
  ProfileShare,
  Notification,
  Message,
} from '../../entities';
import { UpdateProfileDto, ShareProfileDto } from './dto/profile.dto';
import {
  serializeCreatorProfile,
  serializeUserSummary,
  computeInitials,
} from '../../common/profile.serializer';
import { SocialSyncService } from '../social-sync/social-sync.service';
import { PushService } from '../push/push.service';

@Injectable()
export class ProfilesService {
  constructor(
    @InjectRepository(User) private readonly userRepo: Repository<User>,
    @InjectRepository(SocialHandle)
    private readonly socialRepo: Repository<SocialHandle>,
    @InjectRepository(ProfileLink)
    private readonly linkRepo: Repository<ProfileLink>,
    @InjectRepository(ProfileAttachment)
    private readonly attachmentRepo: Repository<ProfileAttachment>,
    @InjectRepository(ProfileMedia)
    private readonly mediaRepo: Repository<ProfileMedia>,
    @InjectRepository(Follow) private readonly followRepo: Repository<Follow>,
    @InjectRepository(ProfileLike)
    private readonly likeRepo: Repository<ProfileLike>,
    @InjectRepository(ProfileShare)
    private readonly shareRepo: Repository<ProfileShare>,
    @InjectRepository(Notification)
    private readonly notificationRepo: Repository<Notification>,
    @InjectRepository(Message)
    private readonly messageRepo: Repository<Message>,
    private readonly socialSyncService: SocialSyncService,
    private readonly pushService: PushService,
  ) {}

  private async getViewerState(viewerId: string | null, targetIds: string[]) {
    if (!viewerId || targetIds.length === 0) {
      return {
        followingSet: new Set<string>(),
        followStatusMap: new Map<string, 'pending' | 'accepted'>(),
        likedSet: new Set<string>(),
      };
    }
    const [follows, likes] = await Promise.all([
      this.followRepo.find({
        where: { followerId: viewerId, followingId: In(targetIds) },
      }),
      this.likeRepo.find({
        where: { userId: viewerId, targetProfileId: In(targetIds) },
      }),
    ]);

    const followingSet = new Set<string>();
    const followStatusMap = new Map<string, 'pending' | 'accepted'>();
    for (const f of follows) {
      if (f.status === 'pending') {
        followStatusMap.set(f.followingId, 'pending');
      } else if (f.status === 'accepted' || !f.status) {
        followingSet.add(f.followingId);
        followStatusMap.set(f.followingId, 'accepted');
      }
    }

    return {
      followingSet,
      followStatusMap,
      likedSet: new Set(likes.map((l) => l.targetProfileId)),
    };
  }

  async getMyProfile(userId: string) {
    const user = await this.userRepo.findOne({
      where: { id: userId },
      relations: ['socialHandles', 'links', 'attachments', 'mediaItems'],
    });
    if (!user) throw new NotFoundException('Profile not found.');
    this.socialSyncService.triggerBackgroundSyncIfStale(
      user.id,
      user.socialHandles,
    );
    return serializeCreatorProfile(user, { isFollowing: false, isLiked: false });
  }

  async updateMyAvatar(userId: string, file?: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('Please select an image file to upload.');
    }
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('Profile not found.');

    const baseUrl = (
      process.env.APP_BASE_URL || 'http://localhost:3000'
    ).replace(/\/$/, '');
    user.avatarUrl = `${baseUrl}/uploads/avatars/${file.filename}`;
    await this.userRepo.save(user);

    return this.getMyProfile(userId);
  }

  async updateFcmToken(userId: string, fcmToken: string | null) {
    const clean = fcmToken ? fcmToken.trim() : null;
    await this.userRepo.update({ id: userId }, { fcmToken: clean });
    return { saved: Boolean(clean) };
  }

  async getPublicProfile(idOrUsername: string, viewerId: string | null) {
    const clean = idOrUsername.trim().toLowerCase().replace(/^@/, '');
    const user = await this.userRepo
      .createQueryBuilder('u')
      .leftJoinAndSelect('u.socialHandles', 'socialHandles')
      .leftJoinAndSelect('u.links', 'links')
      .leftJoinAndSelect('u.attachments', 'attachments')
      .leftJoinAndSelect('u.mediaItems', 'mediaItems')
      .where('u.id = :idOrUsername', { idOrUsername })
      .orWhere('LOWER(u.username) = :clean', { clean })
      .getOne();

    if (!user || !user.isActive) {
      throw new NotFoundException('Creator profile not found.');
    }

    // Increment profileViewsCount if viewer is not the owner
    if (!viewerId || viewerId !== user.id) {
      user.profileViewsCount = Number(user.profileViewsCount || 0) + 1;
      await this.userRepo.update(
        { id: user.id },
        { profileViewsCount: user.profileViewsCount },
      );
    }

    const { followingSet, followStatusMap, likedSet } =
      await this.getViewerState(viewerId, [user.id]);

    this.socialSyncService.triggerBackgroundSyncIfStale(
      user.id,
      user.socialHandles,
    );

    return serializeCreatorProfile(user, {
      isFollowing: followingSet.has(user.id),
      followStatus: followStatusMap.get(user.id) ?? 'none',
      isLiked: likedSet.has(user.id),
    });
  }

  async updateMyProfile(userId: string, dto: UpdateProfileDto) {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('Profile not found.');

    if (dto.username) {
      const cleanUsername = dto.username.trim().toLowerCase().replace(/^@/, '');
      if (cleanUsername !== user.username) {
        const exists = await this.userRepo.findOne({
          where: { username: cleanUsername },
        });
        if (exists) {
          throw new ConflictException({
            message: 'Username is already taken.',
            errors: { username: 'Already taken' },
          });
        }
        user.username = cleanUsername;
      }
    }

    if (dto.email) {
      const cleanEmail = dto.email.trim().toLowerCase();
      if (cleanEmail !== user.email) {
        const exists = await this.userRepo.findOne({
          where: { email: cleanEmail },
        });
        if (exists) {
          throw new ConflictException({
            message: 'Email is already registered.',
            errors: { email: 'Already registered' },
          });
        }
        user.email = cleanEmail;
      }
    }

    if (dto.fullName !== undefined) user.fullName = dto.fullName.trim();
    if (dto.phone !== undefined) user.phone = dto.phone.trim();
    if (dto.headline !== undefined) user.headline = dto.headline.trim();
    if (dto.category !== undefined) user.category = dto.category.trim();
    if (dto.location !== undefined) user.location = dto.location.trim();
    if (dto.bio !== undefined) user.bio = dto.bio.trim();
    if (dto.avatarUrl !== undefined) user.avatarUrl = dto.avatarUrl;
    if (dto.tags !== undefined) user.tags = dto.tags;

    await this.userRepo.save(user);

    if (dto.socialHandles !== undefined) {
      await this.socialRepo.delete({ userId });
      if (dto.socialHandles.length > 0) {
        await this.socialRepo.save(
          dto.socialHandles.map((sh) =>
            this.socialRepo.create({
              id: `sh_${uuidv4().replace(/-/g, '').slice(0, 10)}`,
              userId,
              platform: sh.platform.toLowerCase(),
              handle: sh.handle,
              url: sh.url,
              exactCount: 0,
            }),
          ),
        );
      }
      // Automatically pull real counts whenever social links are updated
      await this.socialSyncService.syncUserSocials(userId).catch(() => null);
    }

    if (dto.links !== undefined) {
      await this.linkRepo.delete({ userId });
      if (dto.links.length > 0) {
        await this.linkRepo.save(
          dto.links.map((l, idx) =>
            this.linkRepo.create({
              id: l.id || `lnk_${uuidv4().replace(/-/g, '').slice(0, 10)}`,
              userId,
              title: l.title,
              subtitle: l.subtitle ?? '',
              url: l.url,
              sortOrder: idx + 1,
            }),
          ),
        );
      }
    }

    if (dto.attachments !== undefined) {
      await this.attachmentRepo.delete({ userId });
      if (dto.attachments.length > 0) {
        await this.attachmentRepo.save(
          dto.attachments.map((a) =>
            this.attachmentRepo.create({
              id: a.id || `att_${uuidv4().replace(/-/g, '').slice(0, 10)}`,
              userId,
              fileName: a.fileName,
              fileType: a.fileType ?? 'PDF',
              fileSize: a.fileSize ?? '1.0 MB',
              fileUrl: a.fileUrl,
              description: a.description ?? '',
            }),
          ),
        );
      }
    }

    if (dto.mediaItems !== undefined) {
      await this.mediaRepo.delete({ userId });
      const valid = dto.mediaItems.filter((m) => m.mediaUrl?.trim());
      if (valid.length > 0) {
        await this.mediaRepo.save(
          valid.map((m, idx) =>
            this.mediaRepo.create({
              id: m.id || `med_${uuidv4().replace(/-/g, '').slice(0, 10)}`,
              userId,
              type: m.type === 'reel' ? 'reel' : 'photo',
              mediaUrl: m.mediaUrl.trim(),
              thumbnailUrl: m.thumbnailUrl?.trim() || m.mediaUrl.trim(),
              title:
                m.title?.trim() ||
                (m.type === 'reel' ? `Reel ${idx + 1}` : `Work ${idx + 1}`),
              caption: m.caption?.trim() || '',
              exactLikes: 0,
              exactViews: 0,
              duration: null,
            }),
          ),
        );
      }
    }

    return this.getMyProfile(userId);
  }

  async getDirectory(
    viewerId: string,
    q?: string,
    category?: string,
    page = 1,
    limit = 20,
  ) {
    const safePage = Math.max(1, Number(page) || 1);
    const safeLimit = Math.min(50, Math.max(1, Number(limit) || 20));

    const users = await this.userRepo.find({
      where: { isActive: true, role: 'creator' },
      relations: ['socialHandles', 'links', 'attachments', 'mediaItems'],
      order: { followersCount: 'DESC' },
    });

    const queryLower = (q || '').trim().toLowerCase();
    const categoryClean = (category || '').trim();

    const filtered = users.filter((u) => {
      if (u.id === viewerId) return false;
      if (
        categoryClean &&
        categoryClean.toLowerCase() !== 'all' &&
        u.category.toLowerCase() !== categoryClean.toLowerCase()
      ) {
        return false;
      }
      if (queryLower) {
        const haystack = [
          u.fullName,
          u.username,
          u.headline,
          u.category,
          u.location,
          u.bio,
          ...(u.tags || []),
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(queryLower)) return false;
      }
      return true;
    });

    const total = filtered.length;
    const start = (safePage - 1) * safeLimit;
    const pageUsers = filtered.slice(start, start + safeLimit);
    const { followingSet, followStatusMap, likedSet } =
      await this.getViewerState(
        viewerId,
        pageUsers.map((u) => u.id),
      );

    return {
      items: pageUsers.map((u) =>
        serializeCreatorProfile(u, {
          isFollowing: followingSet.has(u.id),
          followStatus: followStatusMap.get(u.id) ?? 'none',
          isLiked: likedSet.has(u.id),
        }),
      ),
      total,
      page: safePage,
      hasMore: start + pageUsers.length < total,
    };
  }

  async toggleFollow(viewerId: string, profileId: string) {
    if (viewerId === profileId) {
      throw new BadRequestException('You cannot follow yourself.');
    }

    const [viewer, target] = await Promise.all([
      this.userRepo.findOne({ where: { id: viewerId } }),
      this.userRepo.findOne({ where: { id: profileId, isActive: true } }),
    ]);

    if (!target) throw new NotFoundException('Target creator not found.');
    if (!viewer) throw new NotFoundException('Viewer account not found.');

    const existing = await this.followRepo.findOne({
      where: { followerId: viewerId, followingId: profileId },
    });

    let isFollowing = false;
    let followStatus: 'none' | 'pending' | 'accepted' = 'none';

    if (existing) {
      const wasAccepted = existing.status === 'accepted' || !existing.status;
      await this.followRepo.remove(existing);
      await this.notificationRepo.delete({
        userId: target.id,
        actorId: viewer.id,
        type: 'follow_request',
        actionStatus: 'pending',
      });
      if (wasAccepted) {
        await Promise.all([
          this.socialSyncService.recalculateUserRealCounts(target.id),
          this.socialSyncService.recalculateUserRealCounts(viewer.id),
        ]);
      }
      isFollowing = false;
      followStatus = 'none';
    } else {
      await this.followRepo.save(
        this.followRepo.create({
          followerId: viewerId,
          followingId: profileId,
          status: 'pending',
        }),
      );
      isFollowing = false;
      followStatus = 'pending';

      await this.notificationRepo.save(
        this.notificationRepo.create({
          id: `ntf_${uuidv4().replace(/-/g, '').slice(0, 10)}`,
          userId: target.id,
          actorId: viewer.id,
          type: 'follow_request',
          actionStatus: 'pending',
          title: `${viewer.fullName} requested to follow you.`,
          prefixText: null,
          actorName: viewer.fullName,
          message: ' wants to follow your Creator Club profile.',
          metaText: `@${viewer.username} • ${viewer.followersCount.toLocaleString()} followers`,
          avatarInitials: computeInitials(viewer.fullName),
          avatarUrl: viewer.avatarUrl,
          relatedProfileId: viewer.id,
          isRead: false,
        }),
      );

      this.pushService
        .sendToUser(
          target.id,
          'New Follow Request',
          `${viewer.fullName} (@${viewer.username}) requested to follow you.`,
          { type: 'follow_request', relatedProfileId: viewer.id },
        )
        .catch(() => null);
    }

    const [freshTarget, freshViewer] = await Promise.all([
      this.userRepo.findOne({ where: { id: target.id } }),
      this.userRepo.findOne({ where: { id: viewer.id } }),
    ]);

    return {
      profileId: target.id,
      isFollowing,
      followStatus,
      targetFollowersCount: Number(freshTarget?.followersCount ?? target.followersCount),
      myFollowingCount: Number(freshViewer?.followingCount ?? viewer.followingCount),
    };
  }

  async getFollowers(
    profileId: string,
    viewerId: string | null,
    page = 1,
    limit = 20,
  ) {
    const safePage = Math.max(1, Number(page) || 1);
    const safeLimit = Math.min(50, Math.max(1, Number(limit) || 20));

    const [follows, total] = await this.followRepo.findAndCount({
      where: { followingId: profileId, status: 'accepted' },
      order: { createdAt: 'DESC' },
      skip: (safePage - 1) * safeLimit,
      take: safeLimit,
    });

    const followerIds = follows.map((f) => f.followerId);
    const users = followerIds.length
      ? await this.userRepo.find({ where: { id: In(followerIds) } })
      : [];
    const userMap = new Map(users.map((u) => [u.id, u]));

    const { followingSet } = await this.getViewerState(viewerId, followerIds);

    const items = followerIds
      .map((id) => userMap.get(id))
      .filter(Boolean)
      .map((u) => serializeUserSummary(u!, followingSet.has(u!.id)));

    return {
      items,
      total,
      page: safePage,
      hasMore: (safePage - 1) * safeLimit + items.length < total,
    };
  }

  async getFollowing(
    profileId: string,
    viewerId: string | null,
    page = 1,
    limit = 20,
  ) {
    const safePage = Math.max(1, Number(page) || 1);
    const safeLimit = Math.min(50, Math.max(1, Number(limit) || 20));

    const [follows, total] = await this.followRepo.findAndCount({
      where: { followerId: profileId, status: 'accepted' },
      order: { createdAt: 'DESC' },
      skip: (safePage - 1) * safeLimit,
      take: safeLimit,
    });

    const followingIds = follows.map((f) => f.followingId);
    const users = followingIds.length
      ? await this.userRepo.find({ where: { id: In(followingIds) } })
      : [];
    const userMap = new Map(users.map((u) => [u.id, u]));

    const { followingSet } = await this.getViewerState(viewerId, followingIds);

    const items = followingIds
      .map((id) => userMap.get(id))
      .filter(Boolean)
      .map((u) => serializeUserSummary(u!, followingSet.has(u!.id)));

    return {
      items,
      total,
      page: safePage,
      hasMore: (safePage - 1) * safeLimit + items.length < total,
    };
  }

  async toggleLike(viewerId: string, profileId: string) {
    const [viewer, target] = await Promise.all([
      this.userRepo.findOne({ where: { id: viewerId } }),
      this.userRepo.findOne({ where: { id: profileId, isActive: true } }),
    ]);

    if (!target) throw new NotFoundException('Target creator not found.');

    const existing = await this.likeRepo.findOne({
      where: { userId: viewerId, targetProfileId: profileId },
    });

    let isLiked: boolean;
    if (existing) {
      await this.likeRepo.remove(existing);
      target.likesCount = Math.max(0, Number(target.likesCount) - 1);
      isLiked = false;
    } else {
      await this.likeRepo.save(
        this.likeRepo.create({ userId: viewerId, targetProfileId: profileId }),
      );
      target.likesCount = Number(target.likesCount) + 1;
      isLiked = true;

      if (viewer && viewer.id !== target.id) {
        await this.notificationRepo.save(
          this.notificationRepo.create({
            id: `ntf_${uuidv4().replace(/-/g, '').slice(0, 10)}`,
            userId: target.id,
            actorId: viewer.id,
            type: 'like',
            title: `${viewer.fullName} liked your Creator Club profile.`,
            prefixText: null,
            actorName: viewer.fullName,
            message: ' liked your Creator Club profile.',
            metaText: `${viewer.category} • ${viewer.location || 'Creator Club'}`,
            avatarInitials: computeInitials(viewer.fullName),
            avatarUrl: viewer.avatarUrl,
            relatedProfileId: viewer.id,
            isRead: false,
          }),
        );
      }
    }

    await this.userRepo.update({ id: target.id }, { likesCount: target.likesCount });

    return {
      profileId: target.id,
      isLiked,
      likesCount: target.likesCount,
    };
  }

  async recordShare(
    profileId: string,
    viewerId: string | null,
    dto: ShareProfileDto,
  ) {
    const target = await this.userRepo.findOne({
      where: { id: profileId, isActive: true },
    });
    if (!target) throw new NotFoundException('Target creator not found.');

    const channel = (dto?.channel || 'copy_link').toLowerCase();

    await this.shareRepo.save(
      this.shareRepo.create({
        id: `shr_${uuidv4().replace(/-/g, '').slice(0, 10)}`,
        profileId: target.id,
        userId: viewerId,
        channel,
      }),
    );

    target.sharesCount = Number(target.sharesCount) + 1;
    await this.userRepo.update(
      { id: target.id },
      { sharesCount: target.sharesCount },
    );

    if (viewerId && viewerId !== target.id) {
      const viewer = await this.userRepo.findOne({ where: { id: viewerId } });
      if (viewer) {
        await this.notificationRepo.save(
          this.notificationRepo.create({
            id: `ntf_${uuidv4().replace(/-/g, '').slice(0, 10)}`,
            userId: target.id,
            actorId: viewer.id,
            type: 'share',
            title: `${viewer.fullName} shared your Creator Club profile.`,
            prefixText: null,
            actorName: viewer.fullName,
            message: ` shared your profile via ${channel}.`,
            metaText: channel,
            avatarInitials: computeInitials(viewer.fullName),
            avatarUrl: viewer.avatarUrl,
            relatedProfileId: viewer.id,
            isRead: false,
          }),
        );
      }
    }

    return { sharesCount: target.sharesCount };
  }

  async getMessages(viewerId: string, profileId: string) {
    const target = await this.userRepo.findOne({
      where: { id: profileId, isActive: true },
    });
    if (!target) throw new NotFoundException('Target creator not found.');

    const rows = await this.messageRepo
      .createQueryBuilder('m')
      .where(
        '(m.sender_id = :viewerId AND m.receiver_id = :profileId) OR (m.sender_id = :profileId AND m.receiver_id = :viewerId)',
        { viewerId, profileId },
      )
      .orderBy('m.created_at', 'ASC')
      .getMany();

    return {
      items: rows.map((m) => ({
        id: m.id,
        senderId: m.senderId,
        receiverId: m.receiverId,
        message: m.message,
        isMine: m.senderId === viewerId,
        isRead: Boolean(m.isRead),
        createdAt:
          m.createdAt instanceof Date
            ? m.createdAt.toISOString()
            : new Date(m.createdAt || Date.now()).toISOString(),
      })),
    };
  }

  async sendMessage(viewerId: string, profileId: string, text: string) {
    const cleanText = (text || '').trim();
    if (!cleanText) {
      throw new BadRequestException('Message cannot be empty.');
    }

    const [sender, target] = await Promise.all([
      this.userRepo.findOne({ where: { id: viewerId } }),
      this.userRepo.findOne({ where: { id: profileId, isActive: true } }),
    ]);

    if (!target) throw new NotFoundException('Target creator not found.');
    if (!sender) throw new NotFoundException('Sender account not found.');

    const msg = this.messageRepo.create({
      id: `msg_${uuidv4().replace(/-/g, '').slice(0, 12)}`,
      senderId: viewerId,
      receiverId: target.id,
      message: cleanText,
      isRead: false,
    });
    await this.messageRepo.save(msg);

    if (sender.id !== target.id) {
      await this.notificationRepo.save(
        this.notificationRepo.create({
          id: `ntf_${uuidv4().replace(/-/g, '').slice(0, 10)}`,
          userId: target.id,
          actorId: sender.id,
          type: 'inquiry',
          title: `New message from ${sender.fullName}`,
          prefixText: 'Direct Message • ',
          actorName: sender.fullName,
          message: cleanText,
          metaText: `@${sender.username}`,
          avatarInitials: computeInitials(sender.fullName),
          avatarUrl: sender.avatarUrl,
          relatedProfileId: sender.id,
          isRead: false,
        }),
      );

      this.pushService
        .sendToUser(
          target.id,
          `New message from ${sender.fullName}`,
          cleanText,
          { type: 'inquiry', relatedProfileId: sender.id },
        )
        .catch(() => null);
    }

    return {
      id: msg.id,
      senderId: msg.senderId,
      receiverId: msg.receiverId,
      message: msg.message,
      isMine: true,
      isRead: false,
      createdAt:
        msg.createdAt instanceof Date
          ? msg.createdAt.toISOString()
          : new Date().toISOString(),
    };
  }
}
