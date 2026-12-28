import { Entity, PrimaryColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('trending_topics')
export class TrendingTopic {
  @PrimaryColumn({ type: 'varchar', length: 64 })
  id: string;

  @Column({ type: 'varchar', length: 160 })
  title: string;

  @Column({ type: 'varchar', length: 100 })
  tag: string;

  @Column({ type: 'varchar', length: 60 })
  domain: string;

  @Column({ name: 'connect_category', type: 'varchar', length: 60 })
  connectCategory: string;

  @Column({ name: 'posts_count', type: 'int', default: 0 })
  postsCount: number;

  @Column({ name: 'creators_count', type: 'int', default: 0 })
  creatorsCount: number;

  @Column({ name: 'likes_count', type: 'int', default: 0 })
  likesCount: number;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
