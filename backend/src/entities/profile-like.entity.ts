import { Entity, PrimaryColumn, CreateDateColumn } from 'typeorm';

@Entity('profile_likes')
export class ProfileLike {
  @PrimaryColumn({ name: 'user_id', type: 'varchar', length: 64 })
  userId: string;

  @PrimaryColumn({ name: 'target_profile_id', type: 'varchar', length: 64 })
  targetProfileId: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
