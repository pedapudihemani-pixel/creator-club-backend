import { Entity, PrimaryColumn, CreateDateColumn } from 'typeorm';

@Entity('media_likes')
export class MediaLike {
  @PrimaryColumn({ name: 'user_id', type: 'varchar', length: 64 })
  userId: string;

  @PrimaryColumn({ name: 'media_id', type: 'varchar', length: 64 })
  mediaId: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
