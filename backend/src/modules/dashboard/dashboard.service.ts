import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import {
  User,
  Notification,
  TrendingTopic,
  Follow,
  ProfileLike,
  Opportunity,
  OpportunityApplication,
} from '../../entities';
import { serializeCreatorProfile } from '../../common/profile.serializer';

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(User) private readonly userRepo: Repository<User>,
    @InjectRepository(Notification)
    private readonly notificationRepo: Repository<Notification>,
    @InjectRepository(TrendingTopic)
    private readonly topicRepo: Repository<TrendingTopic>,
    @InjectRepository(Follow) private readonly followRepo: Repository<Follow>,
    @InjectRepository(ProfileLike)
    private readonly likeRepo: Repository<ProfileLike>,
    @InjectRepository(Opportunity)
    private readonly opportunityRepo: Repository<Opportunity>,
    @InjectRepository(OpportunityApplication)
    private readonly appRepo: Repository<OpportunityApplication>,
  ) {}

  private async ensureDefaultOpportunities() {
    const count = await this.opportunityRepo.count();
    if (count > 0) return;
    await this.opportunityRepo.save([
      this.opportunityRepo.create({
        id: 'opp_brand_launch',
        brandName: 'Nykaa Luxe Studio',
        title: 'Festive Reel & Product Unboxing Campaign',
        category: 'Influencer',
        budget: '₹25,000',
        deadline: '30 Dec 2026',
        creatorId: 'usr_hemani',
        creatorName: 'Hemani (@hemani)',
        location: 'Hyderabad, India',
        startDate: '2026-12-20',
        description:
          'Looking for creators to produce 1 vertical reel + 2 story frames featuring our festive luxury edit.',
        isActive: true,
      }),
      this.opportunityRepo.create({
        id: 'opp_tech_podcast',
        brandName: 'FounderCraft AI',
        title: 'Creator & Founder Spotlight Collab',
        category: 'Founder',
        budget: '₹40,000',
        deadline: '15 Jan 2027',
        creatorId: 'usr_ananya',
        creatorName: 'Ananya Reddy (@ananya)',
        location: 'Bengaluru, India',
        startDate: '2027-01-05',
        description:
          'Co-branded YouTube short and podcast feature with top tech founders and digital agencies.',
        isActive: true,
      }),
    ]);
  }

  async getDashboard(userId: string) {
    await this.ensureDefaultOpportunities();

    const [me, unreadNotificationsCount, trendingTopics, opps, myApps] =
      await Promise.all([
        this.userRepo.findOne({
          where: { id: userId },
          relations: ['socialHandles', 'links', 'attachments', 'mediaItems'],
        }),
        this.notificationRepo.count({ where: { userId, isRead: false } }),
        this.topicRepo.find({
          where: { isActive: true },
          order: { likesCount: 'DESC' },
        }),
        this.opportunityRepo.find({
          where: { isActive: true },
          order: { createdAt: 'DESC' },
        }),
        this.appRepo.find({ where: { userId } }),
      ]);

    const appliedSet = new Set(myApps.map((a) => a.opportunityId));

    return {
      myAccount: me ? serializeCreatorProfile(me) : null,
      unreadNotificationsCount,
      trendingTopics: trendingTopics.map((t) => ({
        id: t.id,
        title: t.title,
        tag: t.tag,
        domain: t.domain,
        connectCategory: t.connectCategory,
        postsCount: Number(t.postsCount),
        creatorsCount: Number(t.creatorsCount),
        likesCount: Number(t.likesCount),
      })),
      opportunities: opps.map((o) => ({
        id: o.id,
        brandName: o.brandName,
        title: o.title,
        category: o.category,
        budget: o.budget,
        deadline: o.deadline,
        creatorId: o.creatorId || null,
        creatorName: o.creatorName || '',
        location: o.location || '',
        startDate: o.startDate || '',
        description: o.description,
        isApplied: appliedSet.has(o.id),
      })),
    };
  }

  async applyToOpportunity(userId: string, opportunityId: string) {
    const opp = await this.opportunityRepo.findOne({
      where: { id: opportunityId, isActive: true },
    });
    if (!opp) {
      throw new NotFoundException('Collaboration opportunity not found.');
    }

    const existing = await this.appRepo.findOne({
      where: { opportunityId, userId },
    });
    if (!existing) {
      await this.appRepo.save(
        this.appRepo.create({
          opportunityId,
          userId,
          status: 'applied',
        }),
      );
      await this.notificationRepo.save(
        this.notificationRepo.create({
          id: `ntf_${uuidv4().replace(/-/g, '').slice(0, 10)}`,
          userId,
          actorId: null,
          type: 'inquiry',
          title: `Applied to ${opp.brandName}`,
          prefixText: 'Collaboration • ',
          actorName: opp.brandName,
          message: `Your application for "${opp.title}" has been submitted for review.`,
          metaText: opp.budget,
          avatarInitials: opp.brandName.slice(0, 2).toUpperCase(),
          avatarUrl: null,
          relatedProfileId: null,
          isRead: false,
        }),
      );
    }

    return {
      opportunityId: opp.id,
      isApplied: true,
      status: existing?.status || 'applied',
    };
  }

  async globalSearch(viewerId: string, q?: string) {
    const query = (q || '').trim().toLowerCase();

    const [users, topics] = await Promise.all([
      this.userRepo.find({
        where: { isActive: true, role: 'creator' },
        relations: ['socialHandles', 'links', 'attachments', 'mediaItems'],
        order: { followersCount: 'DESC' },
      }),
      this.topicRepo.find({
        where: { isActive: true },
        order: { likesCount: 'DESC' },
      }),
    ]);

    const matchedUsers = query
      ? users.filter((u) => {
          const hay = [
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
          return hay.includes(query);
        })
      : users.slice(0, 10);

    const matchedTopics = query
      ? topics.filter((t) =>
          `${t.title} ${t.tag} ${t.domain} ${t.connectCategory}`
            .toLowerCase()
            .includes(query),
        )
      : topics;

    const ids = matchedUsers.map((u) => u.id);
    const [follows, likes] = ids.length
      ? await Promise.all([
          this.followRepo.find({
            where: { followerId: viewerId, followingId: In(ids) },
          }),
          this.likeRepo.find({
            where: { userId: viewerId, targetProfileId: In(ids) },
          }),
        ])
      : [[], []];

    const followingSet = new Set(follows.map((f) => f.followingId));
    const likedSet = new Set(likes.map((l) => l.targetProfileId));

    return {
      creators: matchedUsers.map((u) =>
        serializeCreatorProfile(u, {
          isFollowing: followingSet.has(u.id),
          isLiked: likedSet.has(u.id),
        }),
      ),
      topics: matchedTopics.map((t) => ({
        id: t.id,
        title: t.title,
        tag: t.tag,
        domain: t.domain,
        connectCategory: t.connectCategory,
        postsCount: Number(t.postsCount),
        creatorsCount: Number(t.creatorsCount),
        likesCount: Number(t.likesCount),
      })),
    };
  }
}
