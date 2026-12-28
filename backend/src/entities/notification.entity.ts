import { Entity, PrimaryColumn, Column, CreateDateColumn } from 'typeorm';

export type NotificationType =
  | 'follow'
  | 'follow_request'
  | 'like'
  | 'share'
  | 'inquiry'
  | 'system';

@Entity('notifications')
export class Notification {
  @PrimaryColumn({ type: 'varchar', length: 64 })
  id: string;

  @Column({ name: 'user_id', type: 'varchar', length: 64 })
  userId: string;

  @Column({ name: 'actor_id', type: 'varchar', length: 64, nullable: true })
  actorId: string | null;

  @Column({ type: 'varchar', length: 30, default: 'system' })
  type: NotificationType;

  @Column({ type: 'varchar', length: 255 })
  title: string;

  @Column({ name: 'prefix_text', type: 'varchar', length: 120, nullable: true })
  prefixText: string | null;

  @Column({ name: 'actor_name', type: 'varchar', length: 120, nullable: true })
  actorName: string | null;

  @Column({ type: 'text' })
  message: string;

  @Column({ name: 'meta_text', type: 'varchar', length: 120, nullable: true })
  metaText: string | null;

  @Column({ name: 'avatar_initials', type: 'varchar', length: 8, nullable: true })
  avatarInitials: string | null;

  @Column({ name: 'avatar_url', type: 'varchar', length: 500, nullable: true })
  avatarUrl: string | null;

  @Column({ name: 'related_profile_id', type: 'varchar', length: 64, nullable: true })
  relatedProfileId: string | null;

  @Column({ name: 'action_status', type: 'varchar', length: 20, nullable: true })
  actionStatus: 'pending' | 'accepted' | 'rejected' | null;

  @Column({ name: 'is_read', type: 'boolean', default: false })
  isRead: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
