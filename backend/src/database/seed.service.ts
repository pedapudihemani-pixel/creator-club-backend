import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import {
  User,
  SocialHandle,
  ProfileLink,
  ProfileAttachment,
  ProfileMedia,
  Follow,
  ProfileLike,
  Notification,
  TrendingTopic,
} from '../entities';

@Injectable()
export class SeedService implements OnModuleInit {
  private readonly logger = new Logger(SeedService.name);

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
    @InjectRepository(Notification)
    private readonly notificationRepo: Repository<Notification>,
    @InjectRepository(TrendingTopic)
    private readonly topicRepo: Repository<TrendingTopic>,
  ) {}

  async onModuleInit() {
    await this.seedIfEmpty();
  }

  async seedIfEmpty() {
    const existingUsers = await this.userRepo.count();
    if (existingUsers > 0) {
      this.logger.log(
        `Database already has ${existingUsers} users. Skipping auto-seed.`,
      );
      return;
    }

    this.logger.log('Seeding Creator Club initial data...');
    const creatorHash = await bcrypt.hash('password123', 10);
    const adminHash = await bcrypt.hash('Admin@123', 10);

    // 1. Admin Account
    const adminUser = this.userRepo.create({
      id: 'usr_admin',
      fullName: 'Creator Club Admin',
      username: 'admin',
      email: 'admin@creatorclub.app',
      phone: '+91 90000 00001',
      passwordHash: adminHash,
      role: 'admin',
      isActive: true,
      category: 'Business',
      headline: 'Platform Administrator — creatorclub.app',
      location: 'Hyderabad, India',
      bio: 'Official Creator Club platform administration account.',
      avatarUrl: 'https://i.pravatar.cc/300?img=12',
      isVerified: true,
      rating: 5.0,
      reviewsCount: 120,
      followersCount: 12500,
      followingCount: 42,
      likesCount: 48900,
      sharesCount: 2340,
      profileViewsCount: 310000,
      engagementRate: 8.4,
      tags: ['Platform', 'Creator Economy', 'Operations'],
    });

    // 2. Seed Creators (Hemani + 7 diverse creators)
    const creatorsData: Partial<User>[] = [
      {
        id: 'usr_hemani',
        fullName: 'Hemani',
        username: 'hemani',
        email: 'hemani@creatorclub.app',
        phone: '+91 98480 12345',
        passwordHash: creatorHash,
        role: 'creator',
        isActive: true,
        category: 'Influencer',
        headline: 'Luxury Creator & Brand Founder',
        location: 'Hyderabad, India',
        bio: 'Curating modern luxury, digital storytelling, and brand partnerships.',
        avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&q=80',
        isVerified: true,
        rating: 4.9,
        reviewsCount: 46,
        followersCount: 14829,
        followingCount: 412,
        likesCount: 52940,
        sharesCount: 4186,
        profileViewsCount: 194820,
        engagementRate: 6.8,
        tags: ['Luxury Lifestyle', 'Brand Collabs', 'Editorial'],
      },
      {
        id: 'usr_ananya',
        fullName: 'Ananya Reddy',
        username: 'ananya',
        email: 'ananya@creatorclub.app',
        phone: '+91 98481 22334',
        passwordHash: creatorHash,
        role: 'creator',
        isActive: true,
        category: 'Influencer',
        headline: 'Beauty, Fashion & Editorial Host',
        location: 'Hyderabad, India',
        bio: 'High-impact beauty storytelling and global luxury brand campaigns.',
        avatarUrl: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=400&q=80',
        isVerified: true,
        rating: 4.8,
        reviewsCount: 38,
        followersCount: 18420,
        followingCount: 320,
        likesCount: 64120,
        sharesCount: 3290,
        profileViewsCount: 215400,
        engagementRate: 7.2,
        tags: ['Beauty', 'Fashion Week', 'Luxury'],
      },
      {
        id: 'usr_meera',
        fullName: 'Meera Kapoor',
        username: 'meera',
        email: 'meera@creatorclub.app',
        phone: '+91 98201 44556',
        passwordHash: creatorHash,
        role: 'creator',
        isActive: true,
        category: 'Lifestyle',
        headline: 'Travel, Hospitality & Visual Storyteller',
        location: 'Mumbai, India',
        bio: 'Documenting boutique hotels, slow luxury travel, and culinary artistry across Asia & Europe.',
        avatarUrl: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=400&q=80',
        isVerified: true,
        rating: 4.9,
        reviewsCount: 61,
        followersCount: 29481,
        followingCount: 295,
        likesCount: 91230,
        sharesCount: 6840,
        profileViewsCount: 342100,
        engagementRate: 7.9,
        tags: ['Luxury Travel', 'Hospitality', 'Cinematography'],
      },
      {
        id: 'usr_aarav',
        fullName: 'Aarav Mehta',
        username: 'aarav',
        email: 'aarav@creatorclub.app',
        phone: '+91 99001 55667',
        passwordHash: creatorHash,
        role: 'creator',
        isActive: true,
        category: 'Tech & AI',
        headline: 'AI Product Educator & Indie Builder',
        location: 'Bengaluru, India',
        bio: 'Breaking down AI product launches, developer tools, and next-gen consumer apps.',
        avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&q=80',
        isVerified: true,
        rating: 4.9,
        reviewsCount: 54,
        followersCount: 41250,
        followingCount: 188,
        likesCount: 118400,
        sharesCount: 9420,
        profileViewsCount: 489000,
        engagementRate: 8.6,
        tags: ['AI', 'Product Launches', 'SaaS'],
      },
      {
        id: 'usr_vikram',
        fullName: 'Vikram Rao',
        username: 'vikram',
        email: 'vikram@creatorclub.app',
        phone: '+91 98802 66778',
        passwordHash: creatorHash,
        role: 'creator',
        isActive: true,
        category: 'Founder',
        headline: 'D2C Brand Founder & Angel Investor',
        location: 'Bengaluru, India',
        bio: 'Building consumer brands in India. Sharing transparent founder playbooks and growth metrics.',
        avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&q=80',
        isVerified: true,
        rating: 4.8,
        reviewsCount: 29,
        followersCount: 22900,
        followingCount: 510,
        likesCount: 47800,
        sharesCount: 5120,
        profileViewsCount: 268900,
        engagementRate: 5.9,
        tags: ['Founder', 'D2C', 'Startup Growth'],
      },
      {
        id: 'usr_zara',
        fullName: 'Zara Khan',
        username: 'zara',
        email: 'zara@creatorclub.app',
        phone: '+91 98111 77889',
        passwordHash: creatorHash,
        role: 'creator',
        isActive: true,
        category: 'Design',
        headline: 'Creative Director & Brand Identity Designer',
        location: 'New Delhi, India',
        bio: 'Crafting timeless visual identities, luxury packaging, and spatial UI experiences.',
        avatarUrl: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=400&q=80',
        isVerified: true,
        rating: 5.0,
        reviewsCount: 42,
        followersCount: 19640,
        followingCount: 274,
        likesCount: 73500,
        sharesCount: 4890,
        profileViewsCount: 229400,
        engagementRate: 7.4,
        tags: ['Brand Identity', 'UI/UX', 'Art Direction'],
      },
      {
        id: 'usr_rohan',
        fullName: 'Rohan Desai',
        username: 'rohan',
        email: 'rohan@creatorclub.app',
        phone: '+91 98209 88990',
        passwordHash: creatorHash,
        role: 'creator',
        isActive: true,
        category: 'Finance',
        headline: 'Personal Finance & Creator Wealth Strategist',
        location: 'Mumbai, India',
        bio: 'Helping creators and founders master taxes, investing, and long-term wealth.',
        avatarUrl: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=400&q=80',
        isVerified: false,
        rating: 4.7,
        reviewsCount: 19,
        followersCount: 11420,
        followingCount: 145,
        likesCount: 28900,
        sharesCount: 2710,
        profileViewsCount: 142300,
        engagementRate: 6.1,
        tags: ['Personal Finance', 'Creator Tax', 'Investing'],
      },
      {
        id: 'usr_kavya',
        fullName: 'Kavya Nair',
        username: 'kavya',
        email: 'kavya@creatorclub.app',
        phone: '+91 98470 99001',
        passwordHash: creatorHash,
        role: 'creator',
        isActive: true,
        category: 'Fitness',
        headline: 'Holistic Wellness & Pilates Coach',
        location: 'Kochi, India',
        bio: 'Mindful movement, longevity nutrition, and studio retreats for busy creatives.',
        avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400&q=80',
        isVerified: true,
        rating: 4.9,
        reviewsCount: 33,
        followersCount: 16890,
        followingCount: 210,
        likesCount: 54200,
        sharesCount: 3650,
        profileViewsCount: 187500,
        engagementRate: 7.5,
        tags: ['Pilates', 'Wellness', 'Nutrition'],
      },
    ];

    await this.userRepo.save([
      adminUser,
      ...creatorsData.map((c) => this.userRepo.create(c)),
    ]);

    // 3. Social Handles
    const socialHandles = [
      // Hemani
      { id: 'sh_hem_1', userId: 'usr_hemani', platform: 'instagram', handle: '@hemani.official', url: 'https://instagram.com/hemani.official', exactCount: 42815 },
      { id: 'sh_hem_2', userId: 'usr_hemani', platform: 'youtube', handle: 'Hemani Studio', url: 'https://youtube.com/@hemanistudio', exactCount: 64120 },
      { id: 'sh_hem_3', userId: 'usr_hemani', platform: 'linkedin', handle: 'in/hemani-official', url: 'https://linkedin.com/in/hemani-official', exactCount: 28490 },
      { id: 'sh_hem_4', userId: 'usr_hemani', platform: 'x', handle: '@hemani_club', url: 'https://x.com/hemani_club', exactCount: 19340 },
      { id: 'sh_hem_5', userId: 'usr_hemani', platform: 'whatsapp', handle: '+91 98480 12345', url: 'https://wa.me/919848012345', exactCount: 0 },
      { id: 'sh_hem_6', userId: 'usr_hemani', platform: 'website', handle: 'creatorclub.app/hemani', url: 'https://creatorclub.app/hemani', exactCount: 18420 },
      // Ananya
      { id: 'sh_ana_1', userId: 'usr_ananya', platform: 'instagram', handle: '@ananya.reddy', url: 'https://instagram.com/ananya.reddy', exactCount: 58900 },
      { id: 'sh_ana_2', userId: 'usr_ananya', platform: 'youtube', handle: 'Ananya Beauty', url: 'https://youtube.com/@ananyabeauty', exactCount: 31200 },
      // Meera
      { id: 'sh_mee_1', userId: 'usr_meera', platform: 'instagram', handle: '@meera.journeys', url: 'https://instagram.com/meera.journeys', exactCount: 84200 },
      { id: 'sh_mee_2', userId: 'usr_meera', platform: 'youtube', handle: 'Meera Films', url: 'https://youtube.com/@meerafilms', exactCount: 112400 },
      // Aarav
      { id: 'sh_aar_1', userId: 'usr_aarav', platform: 'x', handle: '@aarav_builds', url: 'https://x.com/aarav_builds', exactCount: 67500 },
      { id: 'sh_aar_2', userId: 'usr_aarav', platform: 'youtube', handle: 'Aarav AI Lab', url: 'https://youtube.com/@aaravailab', exactCount: 95400 },
      { id: 'sh_aar_3', userId: 'usr_aarav', platform: 'linkedin', handle: 'in/aarav-mehta', url: 'https://linkedin.com/in/aarav-mehta', exactCount: 42100 },
      // Vikram
      { id: 'sh_vik_1', userId: 'usr_vikram', platform: 'linkedin', handle: 'in/vikram-rao', url: 'https://linkedin.com/in/vikram-rao', exactCount: 53800 },
      { id: 'sh_vik_2', userId: 'usr_vikram', platform: 'x', handle: '@vikramrao_vc', url: 'https://x.com/vikramrao_vc', exactCount: 31900 },
      // Zara
      { id: 'sh_zar_1', userId: 'usr_zara', platform: 'instagram', handle: '@zara.studio', url: 'https://instagram.com/zara.studio', exactCount: 48300 },
      { id: 'sh_zar_2', userId: 'usr_zara', platform: 'website', handle: 'zarastudio.design', url: 'https://zarastudio.design', exactCount: 14200 },
      // Rohan
      { id: 'sh_roh_1', userId: 'usr_rohan', platform: 'youtube', handle: 'Rohan Wealth', url: 'https://youtube.com/@rohanwealth', exactCount: 44600 },
      // Kavya
      { id: 'sh_kav_1', userId: 'usr_kavya', platform: 'instagram', handle: '@kavya.pilates', url: 'https://instagram.com/kavya.pilates', exactCount: 51200 },
    ];
    await this.socialRepo.save(socialHandles.map((s) => this.socialRepo.create(s)));

    // 4. Profile Links
    const links = [
      { id: 'lnk_1', userId: 'usr_hemani', title: 'Brand Collaborations', subtitle: 'Book campaigns & partnerships', url: 'https://creatorclub.app/hemani/collab', sortOrder: 1 },
      { id: 'lnk_2', userId: 'usr_hemani', title: 'Luxury Lookbook 2026', subtitle: 'Curated seasonal style edits', url: 'https://creatorclub.app/hemani/lookbook', sortOrder: 2 },
      { id: 'lnk_3', userId: 'usr_meera', title: 'Hospitality Press Kit', subtitle: 'Hotel & resort visual campaigns', url: 'https://creatorclub.app/meera/press', sortOrder: 1 },
      { id: 'lnk_4', userId: 'usr_aarav', title: 'AI Founders Newsletter', subtitle: 'Weekly deep dives read by 45K+ builders', url: 'https://creatorclub.app/aarav/newsletter', sortOrder: 1 },
      { id: 'lnk_5', userId: 'usr_zara', title: 'Design Studio Portfolio', subtitle: 'Selected brand & UI works', url: 'https://creatorclub.app/zara/work', sortOrder: 1 },
    ];
    await this.linkRepo.save(links.map((l) => this.linkRepo.create(l)));

    // 5. Profile Attachments
    const attachments = [
      {
        id: 'att_1',
        userId: 'usr_hemani',
        fileName: 'Hemani_Media_Kit_2026.pdf',
        fileType: 'PDF',
        fileSize: '2.4 MB',
        fileUrl: 'https://creatorclub.app/kits/Hemani_Media_Kit_2026.pdf',
        description: 'Media Deck & Rate Card',
      },
      {
        id: 'att_2',
        userId: 'usr_aarav',
        fileName: 'Aarav_Sponsorship_Deck.pdf',
        fileType: 'PDF',
        fileSize: '3.1 MB',
        fileUrl: 'https://creatorclub.app/kits/Aarav_Sponsorship_Deck.pdf',
        description: '2026 Sponsorship Packages',
      },
      {
        id: 'att_3',
        userId: 'usr_meera',
        fileName: 'Meera_Travel_Portfolio.pdf',
        fileType: 'PDF',
        fileSize: '4.8 MB',
        fileUrl: 'https://creatorclub.app/kits/Meera_Travel_Portfolio.pdf',
        description: 'Hospitality Case Studies',
      },
    ];
    await this.attachmentRepo.save(
      attachments.map((a) => this.attachmentRepo.create(a)),
    );

    // 6. Profile Media Items (Playable HD MP4 Reels & Editorial Photos)
    const mediaItems: Partial<ProfileMedia>[] = [
      {
        id: 'med_reel_1',
        userId: 'usr_hemani',
        type: 'reel',
        mediaUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
        thumbnailUrl: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=600&q=80',
        title: 'Autumn Luxury Spotlight',
        caption: 'Behind the scenes of our royal editorial campaign shoot.',
        exactLikes: 18420,
        exactViews: 142890,
        duration: '0:15',
      },
      {
        id: 'med_photo_1',
        userId: 'usr_hemani',
        type: 'photo',
        mediaUrl: 'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?w=800&q=80',
        thumbnailUrl: 'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?w=600&q=80',
        title: 'Signature Essence Edit',
        caption: 'Curated luxury essentials & rose-gold aesthetic.',
        exactLikes: 9840,
        exactViews: 41200,
        duration: null,
      },
      {
        id: 'med_reel_3',
        userId: 'usr_ananya',
        type: 'reel',
        mediaUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
        thumbnailUrl: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=600&q=80',
        title: 'Backstage Beauty Runway',
        caption: 'Glam prep and editorial lighting breakdown from Milan.',
        exactLikes: 21340,
        exactViews: 176400,
        duration: '0:15',
      },
      {
        id: 'med_reel_4',
        userId: 'usr_meera',
        type: 'reel',
        mediaUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4',
        thumbnailUrl: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=600&q=80',
        title: 'Amalfi Coast Sunset Reel',
        caption: 'Golden hour drive along the cliffs & boutique stays.',
        exactLikes: 28900,
        exactViews: 214500,
        duration: '0:15',
      },
      {
        id: 'med_photo_2',
        userId: 'usr_meera',
        type: 'photo',
        mediaUrl: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&q=80',
        thumbnailUrl: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=600&q=80',
        title: 'Amalfi Golden Hour',
        caption: 'Slow mornings overlooking the Mediterranean.',
        exactLikes: 24100,
        exactViews: 118500,
        duration: null,
      },
      {
        id: 'med_reel_2',
        userId: 'usr_aarav',
        type: 'reel',
        mediaUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4',
        thumbnailUrl: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=600&q=80',
        title: 'Top 5 AI Agents in 2026',
        caption: 'Hands-on benchmark of the fastest autonomous workflows.',
        exactLikes: 31450,
        exactViews: 289000,
        duration: '1:00',
      },
      {
        id: 'med_reel_5',
        userId: 'usr_kavya',
        type: 'reel',
        mediaUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4',
        thumbnailUrl: 'https://images.unsplash.com/photo-1518611012118-696072aa579a?w=600&q=80',
        title: 'Morning Pilates Flow',
        caption: '15-minute core mobility routine for busy creatives.',
        exactLikes: 14680,
        exactViews: 98300,
        duration: '0:15',
      },
    ];
    await this.mediaRepo.save(mediaItems.map((m) => this.mediaRepo.create(m)));

    // 7. Initial Follows & Likes
    await this.followRepo.save([
      this.followRepo.create({ followerId: 'usr_hemani', followingId: 'usr_meera' }),
      this.followRepo.create({ followerId: 'usr_hemani', followingId: 'usr_aarav' }),
      this.followRepo.create({ followerId: 'usr_ananya', followingId: 'usr_hemani' }),
      this.followRepo.create({ followerId: 'usr_meera', followingId: 'usr_hemani' }),
      this.followRepo.create({ followerId: 'usr_zara', followingId: 'usr_hemani' }),
    ]);

    await this.likeRepo.save([
      this.likeRepo.create({ userId: 'usr_hemani', targetProfileId: 'usr_meera' }),
      this.likeRepo.create({ userId: 'usr_ananya', targetProfileId: 'usr_hemani' }),
    ]);

    // 8. Initial Notifications for Hemani
    const notifications: Partial<Notification>[] = [
      {
        id: 'ntf_1',
        userId: 'usr_hemani',
        actorId: 'usr_ananya',
        type: 'follow',
        title: 'Ananya Reddy started following your Creator Club profile.',
        prefixText: null,
        actorName: 'Ananya Reddy',
        message: ' started following your Creator Club profile.',
        metaText: '18,420 followers',
        avatarInitials: 'AR',
        avatarUrl: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=400&q=80',
        relatedProfileId: 'usr_ananya',
        isRead: false,
      },
      {
        id: 'ntf_2',
        userId: 'usr_hemani',
        actorId: 'usr_meera',
        type: 'like',
        title: 'Meera Kapoor liked your Creator Club profile.',
        prefixText: null,
        actorName: 'Meera Kapoor',
        message: ' liked your Creator Club profile.',
        metaText: 'Lifestyle • Mumbai',
        avatarInitials: 'MK',
        avatarUrl: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=400&q=80',
        relatedProfileId: 'usr_meera',
        isRead: false,
      },
      {
        id: 'ntf_3',
        userId: 'usr_hemani',
        actorId: 'usr_vikram',
        type: 'inquiry',
        title: 'Vikram Rao viewed your Media Kit.',
        prefixText: 'Brand Inquiry • ',
        actorName: 'Vikram Rao',
        message: ' downloaded Hemani_Media_Kit_2026.pdf for a Q4 campaign.',
        metaText: 'Founder • Bengaluru',
        avatarInitials: 'VR',
        avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&q=80',
        relatedProfileId: 'usr_vikram',
        isRead: false,
      },
      {
        id: 'ntf_4',
        userId: 'usr_hemani',
        actorId: null,
        type: 'system',
        title: 'Welcome to Creator Club!',
        prefixText: null,
        actorName: 'Creator Club',
        message: 'Your verified creatorclub.app/hemani profile is live.',
        metaText: 'Verified Badge Active',
        avatarInitials: 'CC',
        avatarUrl: null,
        relatedProfileId: null,
        isRead: true,
      },
    ];
    await this.notificationRepo.save(
      notifications.map((n) => this.notificationRepo.create(n)),
    );

    // 9. Trending Topics
    const topics: Partial<TrendingTopic>[] = [
      {
        id: 'top_1',
        title: 'AI Product Launches',
        tag: '#AIProductLaunches',
        domain: 'Tech',
        connectCategory: 'Tech & AI',
        postsCount: 1840,
        creatorsCount: 420,
        likesCount: 18420,
        isActive: true,
      },
      {
        id: 'top_2',
        title: 'Luxury Editorial Shoots',
        tag: '#LuxuryEditorial',
        domain: 'Fashion',
        connectCategory: 'Influencer',
        postsCount: 2490,
        creatorsCount: 615,
        likesCount: 34200,
        isActive: true,
      },
      {
        id: 'top_3',
        title: 'D2C Founder Playbooks',
        tag: '#FounderPlaybook',
        domain: 'Startups',
        connectCategory: 'Founder',
        postsCount: 1320,
        creatorsCount: 295,
        likesCount: 15800,
        isActive: true,
      },
      {
        id: 'top_4',
        title: 'Minimalist Brand Systems',
        tag: '#MinimalistDesign',
        domain: 'Design',
        connectCategory: 'Design',
        postsCount: 980,
        creatorsCount: 240,
        likesCount: 12950,
        isActive: true,
      },
      {
        id: 'top_5',
        title: 'Slow Luxury Hospitality',
        tag: '#SlowLuxuryTravel',
        domain: 'Travel',
        connectCategory: 'Lifestyle',
        postsCount: 1640,
        creatorsCount: 380,
        likesCount: 27400,
        isActive: true,
      },
      {
        id: 'top_6',
        title: 'Creator Wealth & Tax',
        tag: '#CreatorFinance',
        domain: 'Finance',
        connectCategory: 'Finance',
        postsCount: 740,
        creatorsCount: 165,
        likesCount: 9840,
        isActive: true,
      },
    ];
    await this.topicRepo.save(topics.map((t) => this.topicRepo.create(t)));

    this.logger.log(
      'Seeded 1 admin, 8 creators, 19 social handles, 5 links, 3 attachments, 4 media items, 4 notifications, and 6 trending topics.',
    );
  }
}
