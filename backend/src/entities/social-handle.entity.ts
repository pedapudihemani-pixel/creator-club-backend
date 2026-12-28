import { Entity, PrimaryColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { User } from './user.entity';

@Entity('social_handles')
export class SocialHandle {
  @PrimaryColumn({ type: 'varchar', length: 64 })
  id: string;

  @Column({ name: 'user_id', type: 'varchar', length: 64 })
  userId: string;

  @Column({ type: 'varchar', length: 40 })
  platform: string;

  @Column({ type: 'varchar', length: 160 })
  handle: string;

  @Column({ type: 'varchar', length: 500 })
  url: string;

  @Column({ name: 'exact_count', type: 'int', default: 0 })
  exactCount: number;

  @Column({ name: 'exact_following', type: 'int', default: 0 })
  exactFollowing: number;

  @Column({ name: 'exact_likes', type: 'int', default: 0 })
  exactLikes: number;

  @Column({ name: 'exact_posts', type: 'int', default: 0 })
  exactPosts: number;

  @Column({ name: 'exact_views', type: 'int', default: 0 })
  exactViews: number;

  @Column({ name: 'synced_at', type: 'datetime', nullable: true })
  syncedAt: Date | null;

  @ManyToOne(() => User, (user) => user.socialHandles, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;
}
