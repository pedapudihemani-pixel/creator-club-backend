import { User } from '../entities/user.entity';

export function computeInitials(fullName: string): string {
  const parts = (fullName || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'CC';
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function serializeCreatorProfile(
  user: User,
  options?: {
    isFollowing?: boolean;
    followStatus?: 'none' | 'pending' | 'accepted';
    isLiked?: boolean;
    includeAdminFields?: boolean;
  },
) {
  const base: Record<string, any> = {
    id: user.id,
    fullName: user.fullName,
    username: user.username,
    gridUrl: `creatorclub.app/${user.username}`,
    email: user.email,
    phone: user.phone ?? '',
    headline: user.headline ?? '',
    category: user.category ?? 'Influencer',
    location: user.location ?? '',
    bio: user.bio ?? '',
    avatarInitials: computeInitials(user.fullName),
    avatarUrl: user.avatarUrl ?? null,
    isVerified: Boolean(user.isVerified),
    rating: Number(user.rating ?? 0),
    reviewsCount: Number(user.reviewsCount ?? 0),
    followersCount: Number(user.followersCount ?? 0),
    followingCount: Number(user.followingCount ?? 0),
    likesCount: Number(user.likesCount ?? 0),
    sharesCount: Number(user.sharesCount ?? 0),
    profileViewsCount: Number(user.profileViewsCount ?? 0),
    engagementRate: Number(user.engagementRate ?? 0),
    tags: Array.isArray(user.tags) ? user.tags : [],
    isFollowing: Boolean(options?.isFollowing ?? false),
    followStatus:
      options?.followStatus ?? (options?.isFollowing ? 'accepted' : 'none'),
    isLiked: Boolean(options?.isLiked ?? false),
    socialHandles: (user.socialHandles || []).map((sh) => ({
      platform: sh.platform,
      handle: sh.handle,
      url: sh.url,
      exactCount: Number(sh.exactCount ?? 0),
      exactFollowing: Number(sh.exactFollowing ?? 0),
      exactLikes: Number(sh.exactLikes ?? 0),
      exactPosts: Number(sh.exactPosts ?? 0),
      exactViews: Number(sh.exactViews ?? 0),
    })),
    links: (user.links || [])
      .slice()
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
      .map((l) => ({
        id: l.id,
        title: l.title,
        subtitle: l.subtitle ?? '',
        url: l.url,
      })),
    attachments: (user.attachments || []).map((a) => ({
      id: a.id,
      fileName: a.fileName,
      fileType: a.fileType,
      fileSize: a.fileSize,
      fileUrl: a.fileUrl,
      description: a.description ?? '',
    })),
    mediaItems: (user.mediaItems || []).map((m) => ({
      id: m.id,
      type: m.type,
      mediaUrl: m.mediaUrl,
      thumbnailUrl: m.thumbnailUrl ?? m.mediaUrl,
      title: m.title ?? '',
      caption: m.caption ?? '',
      exactLikes: Number(m.exactLikes ?? 0),
      exactViews: Number(m.exactViews ?? 0),
      duration: m.duration ?? null,
    })),
    joinedAt:
      user.createdAt instanceof Date
        ? user.createdAt.toISOString()
        : new Date(user.createdAt || Date.now()).toISOString(),
  };

  if (options?.includeAdminFields) {
    base.role = user.role;
    base.isActive = Boolean(user.isActive);
  }

  return base;
}

export function serializeUserSummary(user: User, isFollowing = false) {
  return {
    id: user.id,
    fullName: user.fullName,
    username: user.username,
    gridUrl: `creatorclub.app/${user.username}`,
    headline: user.headline ?? '',
    category: user.category ?? 'Influencer',
    avatarInitials: computeInitials(user.fullName),
    avatarUrl: user.avatarUrl ?? null,
    isVerified: Boolean(user.isVerified),
    followersCount: Number(user.followersCount ?? 0),
    isFollowing,
  };
}
