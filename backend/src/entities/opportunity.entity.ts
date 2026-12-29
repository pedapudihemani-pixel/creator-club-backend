import {
  Entity,
  PrimaryColumn,
  Column,
  CreateDateColumn,
} from 'typeorm';

@Entity('opportunities')
export class Opportunity {
  @PrimaryColumn({ type: 'varchar', length: 64 })
  id: string;

  @Column({ name: 'brand_name', type: 'varchar', length: 140 })
  brandName: string;

  @Column({ type: 'varchar', length: 200 })
  title: string;

  @Column({ type: 'varchar', length: 80, default: 'Influencer' })
  category: string;

  @Column({ type: 'varchar', length: 80, default: 'Paid Collab' })
  budget: string;

  @Column({ type: 'varchar', length: 80, default: 'Open' })
  deadline: string;

  @Column({ name: 'creator_id', type: 'varchar', length: 64, nullable: true })
  creatorId: string | null;

  @Column({ name: 'creator_name', type: 'varchar', length: 140, default: '' })
  creatorName: string;

  @Column({ type: 'varchar', length: 140, default: '' })
  location: string;

  @Column({ name: 'start_date', type: 'varchar', length: 40, default: '' })
  startDate: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}

@Entity('opportunity_applications')
export class OpportunityApplication {
  @PrimaryColumn({ name: 'opportunity_id', type: 'varchar', length: 64 })
  opportunityId: string;

  @PrimaryColumn({ name: 'user_id', type: 'varchar', length: 64 })
  userId: string;

  @Column({ type: 'varchar', length: 30, default: 'applied' })
  status: 'applied' | 'approved' | 'rejected';

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
