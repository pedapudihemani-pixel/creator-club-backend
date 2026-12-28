import { Entity, PrimaryColumn, Column, CreateDateColumn } from 'typeorm';

export type FollowStatus = 'pending' | 'accepted' | 'rejected';

@Entity('follows')
export class Follow {
  @PrimaryColumn({ name: 'follower_id', type: 'varchar', length: 64 })
  followerId: string;

  @PrimaryColumn({ name: 'following_id', type: 'varchar', length: 64 })
  followingId: string;

  @Column({ type: 'varchar', length: 20, default: 'accepted' })
  status: FollowStatus;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
