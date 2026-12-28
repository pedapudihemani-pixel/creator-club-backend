import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  User,
  Notification,
  TrendingTopic,
  Follow,
  ProfileLike,
  Opportunity,
  OpportunityApplication,
} from '../../entities';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      User,
      Notification,
      TrendingTopic,
      Follow,
      ProfileLike,
      Opportunity,
      OpportunityApplication,
    ]),
  ],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}
