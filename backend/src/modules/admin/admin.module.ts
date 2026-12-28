import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  User,
  SocialHandle,
  ProfileMedia,
  TrendingTopic,
  Notification,
  Opportunity,
  OpportunityApplication,
} from '../../entities';
import { AuthModule } from '../auth/auth.module';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      User,
      SocialHandle,
      ProfileMedia,
      TrendingTopic,
      Notification,
      Opportunity,
      OpportunityApplication,
    ]),
    AuthModule,
  ],
  controllers: [AdminController],
  providers: [AdminService],
})
export class AdminModule {}
