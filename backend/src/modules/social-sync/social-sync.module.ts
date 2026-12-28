import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  User,
  SocialHandle,
  Follow,
  ProfileLike,
  ProfileMedia,
} from '../../entities';
import { SocialSyncService } from './social-sync.service';
import { SocialSyncController } from './social-sync.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      User,
      SocialHandle,
      Follow,
      ProfileLike,
      ProfileMedia,
    ]),
  ],
  controllers: [SocialSyncController],
  providers: [SocialSyncService],
  exports: [SocialSyncService],
})
export class SocialSyncModule {}
