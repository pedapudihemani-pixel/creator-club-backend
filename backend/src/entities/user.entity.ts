import {
  Entity,
  PrimaryColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
} from 'typeorm';
import { SocialHandle } from './social-handle.entity';
import { ProfileLink } from './profile-link.entity';
import { ProfileAttachment } from './profile-attachment.entity';
import { ProfileMedia } from './profile-media.entity';

@Entity('users')
export class User {
  @PrimaryColumn({ type: 'varchar', length: 64 })
  id: string;

  @Column({ name: 'full_name', type: 'varchar', length: 120 })
  fullName: string;

  @Column({ type: 'varchar', length: 80, unique: true })
  username: string;

  @Column({ type: 'varchar', length: 160, unique: true })
  email: string;

  @Column({ type: 'varchar', length: 40, nullable: true })
  phone: string | null;

  @Column({ name: 'password_hash', type: 'varchar', length: 255 })
  passwordHash: string;

  @Column({ type: 'varchar', length: 20, default: 'creator' })
  role: 'creator' | 'admin';

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

  @Column({ type: 'varchar', length: 60, default: 'Influencer' })
  category: string;

  @Column({ type: 'varchar', length: 200, default: '' })
  headline: string;

  @Column({ type: 'varchar', length: 120, default: '' })
  location: string;

  @Column({ type: 'text', nullable: true })
  bio: string;

  @Column({ name: 'avatar_url', type: 'varchar', length: 500, nullable: true })
  avatarUrl: string | null;

  @Column({ name: 'is_verified', type: 'boolean', default: false })
  isVerified: boolean;

  @Column({ type: 'float', default: 0 })
  rating: number;

  @Column({ name: 'reviews_count', type: 'int', default: 0 })
  reviewsCount: number;

  @Column({ name: 'followers_count', type: 'int', default: 0 })
  followersCount: number;

  @Column({ name: 'following_count', type: 'int', default: 0 })
  followingCount: number;

  @Column({ name: 'likes_count', type: 'int', default: 0 })
  likesCount: number;

  @Column({ name: 'shares_count', type: 'int', default: 0 })
  sharesCount: number;

  @Column({ name: 'profile_views_count', type: 'int', default: 0 })
  profileViewsCount: number;

  @Column({ name: 'engagement_rate', type: 'float', default: 0 })
  engagementRate: number;

  @Column({ type: 'simple-json', nullable: true })
  tags: string[];

  @Column({ name: 'refresh_token_hash', type: 'varchar', length: 255, nullable: true })
  refreshTokenHash: string | null;

  @Column({ name: 'reset_token', type: 'varchar', length: 120, nullable: true })
  resetToken: string | null;

  @Column({ name: 'fcm_token', type: 'varchar', length: 500, nullable: true })
  fcmToken: string | null;

  @Column({ name: 'reset_token_expires_at', type: 'datetime', nullable: true })
  resetTokenExpiresAt: Date | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @OneToMany(() => SocialHandle, (sh) => sh.user, { cascade: true })
  socialHandles: SocialHandle[];

  @OneToMany(() => ProfileLink, (pl) => pl.user, { cascade: true })
  links: ProfileLink[];

  @OneToMany(() => ProfileAttachment, (pa) => pa.user, { cascade: true })
  attachments: ProfileAttachment[];

  @OneToMany(() => ProfileMedia, (pm) => pm.user, { cascade: true })
  mediaItems: ProfileMedia[];
}
