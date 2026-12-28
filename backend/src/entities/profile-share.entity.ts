import { Entity, PrimaryColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('profile_shares')
export class ProfileShare {
  @PrimaryColumn({ type: 'varchar', length: 64 })
  id: string;

  @Column({ name: 'profile_id', type: 'varchar', length: 64 })
  profileId: string;

  @Column({ name: 'user_id', type: 'varchar', length: 64, nullable: true })
  userId: string | null;

  @Column({ type: 'varchar', length: 40, default: 'copy_link' })
  channel: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
