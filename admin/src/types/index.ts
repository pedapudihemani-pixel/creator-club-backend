export interface SocialHandle {
  platform: string;
  handle: string;
  url: string;
  exactCount: number;
}

export interface CreatorProfile {
  id: string;
  fullName: string;
  username: string;
  gridUrl: string;
  email: string;
  phone: string;
  headline: string;
  category: string;
  location: string;
  bio: string;
  avatarInitials: string;
  avatarUrl: string | null;
  isVerified: boolean;
  isActive?: boolean;
  rating: number;
  reviewsCount: number;
  followersCount: number;
  followingCount: number;
  likesCount: number;
  sharesCount: number;
  profileViewsCount: number;
  engagementRate: number;
  tags: string[];
  socialHandles: SocialHandle[];
  joinedAt: string;
}

export interface TrendingTopic {
  id: string;
  title: string;
  tag: string;
  domain: string;
  connectCategory: string;
  postsCount: number;
  creatorsCount: number;
  likesCount: number;
  isActive: boolean;
}

export interface AdminMediaItem {
  id: string;
  userId: string;
  creatorName: string;
  creatorUsername: string;
  type: 'photo' | 'reel';
  mediaUrl: string;
  thumbnailUrl: string;
  title: string;
  caption: string;
  duration: string | null;
  exactLikes: number;
  exactViews: number;
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  userId: string;
  type: 'follow' | 'like' | 'share' | 'inquiry' | 'system';
  title: string;
  actorName: string | null;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface AdminStats {
  kpis: {
    totalCreators: number;
    verifiedCreators: number;
    activeCreators: number;
    totalFollowers: number;
    totalLikes: number;
    totalShares: number;
    totalProfileViews: number;
    totalMedia: number;
    totalTopics: number;
  };
  categoryBreakdown: { category: string; count: number }[];
  topCreators: CreatorProfile[];
  recentNotifications: NotificationItem[];
}

export interface OpportunityApplicant {
  userId: string;
  fullName: string;
  username: string;
  category: string;
  status: 'applied' | 'approved' | 'rejected';
  appliedAt: string;
}

export interface AdminOpportunity {
  id: string;
  brandName: string;
  title: string;
  category: string;
  budget: string;
  deadline: string;
  creatorId: string | null;
  creatorName: string;
  location: string;
  startDate: string;
  description: string;
  isActive: boolean;
  applicantsCount: number;
  applicants: OpportunityApplicant[];
  createdAt: string;
}

export type TabKey =
  | 'overview'
  | 'creators'
  | 'topics'
  | 'collaborations'
  | 'media'
  | 'notifications';
