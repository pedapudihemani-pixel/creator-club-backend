import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import {
  User,
  SocialHandle,
  ProfileMedia,
  TrendingTopic,
  Notification,
  Opportunity,
  OpportunityApplication,
} from '../../entities';
import { AuthService } from '../auth/auth.service';
import { PushService } from '../push/push.service';
import { serializeCreatorProfile } from '../../common/profile.serializer';

@Injectable()
export class AdminService {
  constructor(
    @InjectRepository(User) private readonly userRepo: Repository<User>,
    @InjectRepository(SocialHandle)
    private readonly socialRepo: Repository<SocialHandle>,
    @InjectRepository(ProfileMedia)
    private readonly mediaRepo: Repository<ProfileMedia>,
    @InjectRepository(TrendingTopic)
    private readonly topicRepo: Repository<TrendingTopic>,
    @InjectRepository(Notification)
    private readonly notificationRepo: Repository<Notification>,
    @InjectRepository(Opportunity)
    private readonly opportunityRepo: Repository<Opportunity>,
    @InjectRepository(OpportunityApplication)
    private readonly appRepo: Repository<OpportunityApplication>,
    private readonly authService: AuthService,
    private readonly pushService: PushService,
  ) {}

  async adminLogin(identifier: string, password: string) {
    const result = await this.authService.login({
      identifier,
      password,
      rememberMe: true,
    });
    const user = await this.userRepo.findOne({ where: { id: result.profile.id } });
    if (!user || user.role !== 'admin') {
      throw new UnauthorizedException('Admin access denied.');
    }
    return result;
  }

  async getStats() {
    const [creators, mediaCount, topics, recentNotifications] = await Promise.all([
      this.userRepo.find({
        where: { role: 'creator' },
        relations: ['socialHandles', 'mediaItems'],
        order: { followersCount: 'DESC' },
      }),
      this.mediaRepo.count(),
      this.topicRepo.find({ order: { likesCount: 'DESC' } }),
      this.notificationRepo.find({
        order: { createdAt: 'DESC' },
        take: 10,
      }),
    ]);

    const totalCreators = creators.length;
    const verifiedCreators = creators.filter((c) => c.isVerified).length;
    const activeCreators = creators.filter((c) => c.isActive).length;
    const totalFollowers = creators.reduce(
      (sum, c) => sum + Number(c.followersCount || 0),
      0,
    );
    const totalLikes = creators.reduce(
      (sum, c) => sum + Number(c.likesCount || 0),
      0,
    );
    const totalShares = creators.reduce(
      (sum, c) => sum + Number(c.sharesCount || 0),
      0,
    );
    const totalProfileViews = creators.reduce(
      (sum, c) => sum + Number(c.profileViewsCount || 0),
      0,
    );

    const categoryMap: Record<string, number> = {};
    for (const c of creators) {
      const cat = c.category || 'Other';
      categoryMap[cat] = (categoryMap[cat] || 0) + 1;
    }

    const categoryBreakdown = Object.entries(categoryMap)
      .map(([category, count]) => ({ category, count }))
      .sort((a, b) => b.count - a.count);

    return {
      kpis: {
        totalCreators,
        verifiedCreators,
        activeCreators,
        totalFollowers,
        totalLikes,
        totalShares,
        totalProfileViews,
        totalMedia: mediaCount,
        totalTopics: topics.length,
      },
      categoryBreakdown,
      topCreators: creators
        .slice(0, 6)
        .map((c) => serializeCreatorProfile(c, { includeAdminFields: true })),
      recentNotifications: recentNotifications.map((n) => ({
        id: n.id,
        userId: n.userId,
        type: n.type,
        title: n.title,
        actorName: n.actorName,
        message: n.message,
        isRead: Boolean(n.isRead),
        createdAt:
          n.createdAt instanceof Date
            ? n.createdAt.toISOString()
            : new Date(n.createdAt || Date.now()).toISOString(),
      })),
    };
  }

  async listCreators(
    q?: string,
    category?: string,
    verified?: string,
    status?: string,
  ) {
    const users = await this.userRepo.find({
      where: { role: 'creator' },
      relations: ['socialHandles', 'links', 'attachments', 'mediaItems'],
      order: { createdAt: 'DESC' },
    });

    const qLower = (q || '').trim().toLowerCase();
    const filtered = users.filter((u) => {
      if (
        category &&
        category.toLowerCase() !== 'all' &&
        u.category.toLowerCase() !== category.toLowerCase()
      ) {
        return false;
      }
      if (verified === 'true' && !u.isVerified) return false;
      if (verified === 'false' && u.isVerified) return false;
      if (status === 'active' && !u.isActive) return false;
      if (status === 'suspended' && u.isActive) return false;
      if (qLower) {
        const hay = `${u.fullName} ${u.username} ${u.email} ${u.category} ${u.location} ${u.headline}`.toLowerCase();
        if (!hay.includes(qLower)) return false;
      }
      return true;
    });

    return {
      total: filtered.length,
      items: filtered.map((u) =>
        serializeCreatorProfile(u, { includeAdminFields: true }),
      ),
    };
  }

  async createCreator(body: any) {
    const cleanUsername = (body.username || '')
      .trim()
      .toLowerCase()
      .replace(/^@/, '');
    const cleanEmail = (body.email || '').trim().toLowerCase();

    if (!cleanUsername || !cleanEmail || !body.fullName) {
      throw new ConflictException(
        'fullName, username, and email are required.',
      );
    }

    const exists = await this.userRepo
      .createQueryBuilder('u')
      .where('LOWER(u.username) = :u OR LOWER(u.email) = :e', {
        u: cleanUsername,
        e: cleanEmail,
      })
      .getOne();

    if (exists) {
      throw new ConflictException(
        'A creator with this username or email already exists.',
      );
    }

    const userId = `usr_${uuidv4().replace(/-/g, '').slice(0, 12)}`;
    const passwordHash = await bcrypt.hash(body.password || 'password123', 10);

    const user = this.userRepo.create({
      id: userId,
      fullName: body.fullName.trim(),
      username: cleanUsername,
      email: cleanEmail,
      phone: body.phone?.trim() || null,
      passwordHash,
      role: 'creator',
      isActive: body.isActive !== undefined ? Boolean(body.isActive) : true,
      category: body.category?.trim() || 'Influencer',
      headline: body.headline?.trim() || '',
      location: body.location?.trim() || '',
      bio: body.bio?.trim() || '',
      avatarUrl: body.avatarUrl?.trim() || null,
      isVerified: Boolean(body.isVerified ?? false),
      rating: Number(body.rating ?? 4.8),
      reviewsCount: Number(body.reviewsCount ?? 0),
      followersCount: Number(body.followersCount ?? 0),
      followingCount: Number(body.followingCount ?? 0),
      likesCount: Number(body.likesCount ?? 0),
      sharesCount: Number(body.sharesCount ?? 0),
      profileViewsCount: Number(body.profileViewsCount ?? 0),
      engagementRate: Number(body.engagementRate ?? 5.5),
      tags: Array.isArray(body.tags)
        ? body.tags
        : typeof body.tags === 'string' && body.tags.trim()
          ? body.tags.split(',').map((t: string) => t.trim()).filter(Boolean)
          : [],
    });

    await this.userRepo.save(user);

    if (Array.isArray(body.socialHandles) && body.socialHandles.length > 0) {
      await this.socialRepo.save(
        body.socialHandles.map((sh: any) =>
          this.socialRepo.create({
            id: `sh_${uuidv4().replace(/-/g, '').slice(0, 10)}`,
            userId,
            platform: (sh.platform || 'instagram').toLowerCase(),
            handle: sh.handle || `@${cleanUsername}`,
            url: sh.url || `https://creatorclub.app/${cleanUsername}`,
            exactCount: Number(sh.exactCount ?? 0),
          }),
        ),
      );
    }

    const fullUser = await this.userRepo.findOne({
      where: { id: userId },
      relations: ['socialHandles', 'links', 'attachments', 'mediaItems'],
    });
    return serializeCreatorProfile(fullUser!, { includeAdminFields: true });
  }

  async updateCreator(id: string, body: any) {
    const user = await this.userRepo.findOne({ where: { id } });
    if (!user) throw new NotFoundException('Creator not found.');

    if (body.fullName !== undefined) user.fullName = body.fullName.trim();
    if (body.headline !== undefined) user.headline = body.headline.trim();
    if (body.category !== undefined) user.category = body.category.trim();
    if (body.location !== undefined) user.location = body.location.trim();
    if (body.bio !== undefined) user.bio = body.bio.trim();
    if (body.phone !== undefined) user.phone = body.phone.trim();
    if (body.avatarUrl !== undefined) user.avatarUrl = body.avatarUrl;
    if (body.isVerified !== undefined) user.isVerified = Boolean(body.isVerified);
    if (body.isActive !== undefined) user.isActive = Boolean(body.isActive);
    if (body.followersCount !== undefined)
      user.followersCount = Number(body.followersCount);
    if (body.likesCount !== undefined) user.likesCount = Number(body.likesCount);
    if (body.engagementRate !== undefined)
      user.engagementRate = Number(body.engagementRate);
    if (body.tags !== undefined) {
      user.tags = Array.isArray(body.tags)
        ? body.tags
        : String(body.tags)
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean);
    }

    await this.userRepo.save(user);

    const fullUser = await this.userRepo.findOne({
      where: { id },
      relations: ['socialHandles', 'links', 'attachments', 'mediaItems'],
    });
    return serializeCreatorProfile(fullUser!, { includeAdminFields: true });
  }

  async deleteCreator(id: string) {
    const user = await this.userRepo.findOne({ where: { id } });
    if (!user) throw new NotFoundException('Creator not found.');
    if (user.role === 'admin') {
      throw new ConflictException('Cannot delete admin account.');
    }
    await this.userRepo.remove(user);
    return { __customResponse: true, message: 'Creator deleted.' };
  }

  async listTopics() {
    const topics = await this.topicRepo.find({ order: { likesCount: 'DESC' } });
    return { total: topics.length, items: topics };
  }

  async createTopic(body: any) {
    const topic = this.topicRepo.create({
      id: `top_${uuidv4().replace(/-/g, '').slice(0, 8)}`,
      title: body.title,
      tag: body.tag?.startsWith('#') ? body.tag : `#${body.tag || 'Trending'}`,
      domain: body.domain || 'General',
      connectCategory: body.connectCategory || 'Influencer',
      postsCount: Number(body.postsCount ?? 0),
      creatorsCount: Number(body.creatorsCount ?? 0),
      likesCount: Number(body.likesCount ?? 0),
      isActive: body.isActive !== undefined ? Boolean(body.isActive) : true,
    });
    await this.topicRepo.save(topic);
    return topic;
  }

  async updateTopic(id: string, body: any) {
    const topic = await this.topicRepo.findOne({ where: { id } });
    if (!topic) throw new NotFoundException('Topic not found.');
    Object.assign(topic, {
      ...(body.title !== undefined ? { title: body.title } : {}),
      ...(body.tag !== undefined ? { tag: body.tag } : {}),
      ...(body.domain !== undefined ? { domain: body.domain } : {}),
      ...(body.connectCategory !== undefined
        ? { connectCategory: body.connectCategory }
        : {}),
      ...(body.postsCount !== undefined
        ? { postsCount: Number(body.postsCount) }
        : {}),
      ...(body.creatorsCount !== undefined
        ? { creatorsCount: Number(body.creatorsCount) }
        : {}),
      ...(body.likesCount !== undefined
        ? { likesCount: Number(body.likesCount) }
        : {}),
      ...(body.isActive !== undefined ? { isActive: Boolean(body.isActive) } : {}),
    });
    await this.topicRepo.save(topic);
    return topic;
  }

  async deleteTopic(id: string) {
    const topic = await this.topicRepo.findOne({ where: { id } });
    if (!topic) throw new NotFoundException('Topic not found.');
    await this.topicRepo.remove(topic);
    return { __customResponse: true, message: 'Topic deleted.' };
  }

  async listMedia() {
    const media = await this.mediaRepo.find({
      relations: ['user'],
      order: { createdAt: 'DESC' },
    });
    return {
      total: media.length,
      items: media.map((m) => ({
        id: m.id,
        userId: m.userId,
        creatorName: m.user?.fullName || 'Unknown',
        creatorUsername: m.user?.username || '',
        type: m.type,
        mediaUrl: m.mediaUrl,
        thumbnailUrl: m.thumbnailUrl || m.mediaUrl,
        title: m.title,
        caption: m.caption,
        duration: m.duration,
        exactLikes: Number(m.exactLikes),
        exactViews: Number(m.exactViews),
        createdAt:
          m.createdAt instanceof Date
            ? m.createdAt.toISOString()
            : new Date(m.createdAt || Date.now()).toISOString(),
      })),
    };
  }

  async createMedia(
    body: {
      userId: string;
      type?: 'photo' | 'reel';
      mediaUrl?: string;
      thumbnailUrl?: string;
      title?: string;
      caption?: string;
      duration?: string;
    },
    file?: Express.Multer.File,
  ) {
    const creator = await this.userRepo.findOne({ where: { id: body.userId } });
    if (!creator) throw new NotFoundException('Creator not found.');

    const baseUrl = (
      process.env.APP_BASE_URL || 'http://localhost:3000'
    ).replace(/\/$/, '');

    const inferredType: 'photo' | 'reel' =
      body.type === 'reel' || (file && file.mimetype.startsWith('video/'))
        ? 'reel'
        : 'photo';

    const resolvedMediaUrl = file
      ? `${baseUrl}/uploads/media/${file.filename}`
      : (body.mediaUrl || '').trim();

    if (!resolvedMediaUrl) {
      throw new ConflictException('Please upload a file or provide a mediaUrl.');
    }

    const media = this.mediaRepo.create({
      id: `med_${inferredType}_${uuidv4().replace(/-/g, '').slice(0, 8)}`,
      userId: creator.id,
      type: inferredType,
      mediaUrl: resolvedMediaUrl,
      thumbnailUrl:
        body.thumbnailUrl?.trim() ||
        (inferredType === 'photo'
          ? resolvedMediaUrl
          : 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=600&q=80'),
      title: body.title?.trim() || (file ? file.originalname : 'Untitled Media'),
      caption: body.caption?.trim() || '',
      duration: inferredType === 'reel' ? body.duration?.trim() || '0:30' : null,
      exactLikes: 0,
      exactViews: 0,
    });

    await this.mediaRepo.save(media);
    return {
      ...media,
      creatorName: creator.fullName,
      creatorUsername: creator.username,
    };
  }

  async deleteMedia(id: string) {
    const media = await this.mediaRepo.findOne({ where: { id } });
    if (!media) throw new NotFoundException('Media not found.');
    await this.mediaRepo.remove(media);
    return { __customResponse: true, message: 'Media removed.' };
  }

  async listNotifications() {
    const items = await this.notificationRepo.find({
      order: { createdAt: 'DESC' },
      take: 50,
    });
    return { total: items.length, items };
  }

  async broadcastNotification(body: {
    targetUserId?: string;
    title: string;
    message: string;
    type?: 'system' | 'inquiry';
    metaText?: string;
  }) {
    const targets =
      body.targetUserId && body.targetUserId !== 'all'
        ? await this.userRepo.find({ where: { id: body.targetUserId } })
        : await this.userRepo.find({ where: { role: 'creator', isActive: true } });

    const created = targets.map((u) =>
      this.notificationRepo.create({
        id: `ntf_${uuidv4().replace(/-/g, '').slice(0, 10)}`,
        userId: u.id,
        actorId: null,
        type: body.type || 'system',
        title: body.title,
        prefixText: null,
        actorName: 'Creator Club',
        message: body.message,
        metaText: body.metaText || 'Official Announcement',
        avatarInitials: 'CC',
        avatarUrl: null,
        relatedProfileId: null,
        isRead: false,
      }),
    );

    if (created.length) {
      await this.notificationRepo.save(created);
    }

    const pushResult = await this.pushService.sendToUsers(
      targets.map((u) => u.id),
      body.title,
      body.message,
      { type: body.type || 'system' },
    );

    return {
      sentCount: created.length,
      pushSentCount: pushResult.sent,
      message: `Notification sent to ${created.length} creator(s) (${pushResult.sent} push delivered).`,
    };
  }

  async uploadCreatorAvatar(file?: Express.Multer.File, creatorId?: string) {
    if (!file) {
      throw new ConflictException('Please select an image file to upload.');
    }
    const baseUrl = (
      process.env.APP_BASE_URL || 'http://localhost:3000'
    ).replace(/\/$/, '');
    const avatarUrl = `${baseUrl}/uploads/avatars/${file.filename}`;

    if (creatorId) {
      const user = await this.userRepo.findOne({ where: { id: creatorId } });
      if (user) {
        user.avatarUrl = avatarUrl;
        await this.userRepo.save(user);
      }
    }

    return { avatarUrl };
  }

  // ── Collaborations & Opportunities CRUD + Applicants ──────────────────────

  async listOpportunities() {
    const [opps, apps, users] = await Promise.all([
      this.opportunityRepo.find({ order: { createdAt: 'DESC' } }),
      this.appRepo.find({ order: { createdAt: 'DESC' } }),
      this.userRepo.find({ select: ['id', 'fullName', 'username', 'category'] }),
    ]);

    const userMap = new Map(users.map((u) => [u.id, u]));

    const items = opps.map((o) => {
      const oppApps = apps
        .filter((a) => a.opportunityId === o.id)
        .map((a) => {
          const u = userMap.get(a.userId);
          return {
            userId: a.userId,
            fullName: u?.fullName || 'Creator',
            username: u?.username || 'creator',
            category: u?.category || 'Influencer',
            status: a.status,
            appliedAt:
              a.createdAt instanceof Date
                ? a.createdAt.toISOString()
                : new Date(a.createdAt || Date.now()).toISOString(),
          };
        });

      return {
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
        isActive: Boolean(o.isActive),
        applicantsCount: oppApps.length,
        applicants: oppApps,
        createdAt:
          o.createdAt instanceof Date
            ? o.createdAt.toISOString()
            : new Date(o.createdAt || Date.now()).toISOString(),
      };
    });

    return { total: items.length, items };
  }

  async createOpportunity(body: {
    brandName: string;
    title: string;
    category?: string;
    budget?: string;
    deadline?: string;
    creatorId?: string | null;
    creatorName?: string;
    location?: string;
    startDate?: string;
    description?: string;
    isActive?: boolean;
  }) {
    let resolvedCreatorName = (body.creatorName || '').trim();
    if (!resolvedCreatorName && body.creatorId) {
      const c = await this.userRepo.findOne({ where: { id: body.creatorId } });
      if (c) resolvedCreatorName = `${c.fullName} (@${c.username})`;
    }
    const opp = this.opportunityRepo.create({
      id: `opp_${uuidv4().replace(/-/g, '').slice(0, 10)}`,
      brandName: (body.brandName || '').trim(),
      title: (body.title || '').trim(),
      category: (body.category || 'Influencer').trim(),
      budget: (body.budget || 'Paid Collab').trim(),
      deadline: (body.deadline || 'Open').trim(),
      creatorId: body.creatorId ? String(body.creatorId).trim() : null,
      creatorName: resolvedCreatorName,
      location: (body.location || '').trim(),
      startDate: (body.startDate || '').trim(),
      description: (body.description || '').trim(),
      isActive: body.isActive !== false,
    });
    await this.opportunityRepo.save(opp);
    return { ...opp, applicantsCount: 0, applicants: [] };
  }

  async updateOpportunity(id: string, body: any) {
    const opp = await this.opportunityRepo.findOne({ where: { id } });
    if (!opp) throw new NotFoundException('Collaboration not found.');
    if (body.brandName !== undefined) opp.brandName = String(body.brandName).trim();
    if (body.title !== undefined) opp.title = String(body.title).trim();
    if (body.category !== undefined) opp.category = String(body.category).trim();
    if (body.budget !== undefined) opp.budget = String(body.budget).trim();
    if (body.deadline !== undefined) opp.deadline = String(body.deadline).trim();
    if (body.creatorId !== undefined) {
      opp.creatorId = body.creatorId ? String(body.creatorId).trim() : null;
      if (opp.creatorId && !body.creatorName) {
        const c = await this.userRepo.findOne({ where: { id: opp.creatorId } });
        opp.creatorName = c ? `${c.fullName} (@${c.username})` : '';
      }
    }
    if (body.creatorName !== undefined) opp.creatorName = String(body.creatorName).trim();
    if (body.location !== undefined) opp.location = String(body.location).trim();
    if (body.startDate !== undefined) opp.startDate = String(body.startDate).trim();
    if (body.description !== undefined) opp.description = String(body.description).trim();
    if (body.isActive !== undefined) opp.isActive = Boolean(body.isActive);
    await this.opportunityRepo.save(opp);
    return opp;
  }

  async deleteOpportunity(id: string) {
    const opp = await this.opportunityRepo.findOne({ where: { id } });
    if (!opp) throw new NotFoundException('Collaboration not found.');
    await this.appRepo.delete({ opportunityId: id });
    await this.opportunityRepo.remove(opp);
    return { __customResponse: true, message: 'Collaboration deleted.' };
  }

  async updateApplicantStatus(
    opportunityId: string,
    userId: string,
    status: 'approved' | 'rejected',
  ) {
    const [opp, app] = await Promise.all([
      this.opportunityRepo.findOne({ where: { id: opportunityId } }),
      this.appRepo.findOne({ where: { opportunityId, userId } }),
    ]);
    if (!opp || !app) throw new NotFoundException('Application not found.');
    app.status = status === 'approved' ? 'approved' : 'rejected';
    await this.appRepo.save(app);

    await this.notificationRepo.save(
      this.notificationRepo.create({
        id: `ntf_${uuidv4().replace(/-/g, '').slice(0, 10)}`,
        userId,
        actorId: null,
        type: 'inquiry',
        title:
          app.status === 'approved'
            ? `Collaboration Approved — ${opp.brandName}`
            : `Collaboration Update — ${opp.brandName}`,
        prefixText: 'Collaboration • ',
        actorName: opp.brandName,
        message:
          app.status === 'approved'
            ? `Congratulations! You have been selected for "${opp.title}" (${opp.budget}).`
            : `Thank you for applying to "${opp.title}". This campaign slot has been filled.`,
        metaText: opp.budget,
        avatarInitials: opp.brandName.slice(0, 2).toUpperCase(),
        avatarUrl: null,
        relatedProfileId: null,
        isRead: false,
      }),
    );

    return { opportunityId, userId, status: app.status };
  }
}
