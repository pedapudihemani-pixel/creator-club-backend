import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  User,
  SocialHandle,
  ProfileLink,
  ProfileAttachment,
  ProfileMedia,
  Follow,
  ProfileLike,
  ProfileShare,
  Notification,
  Message,
} from '../../entities';
import { ProfilesController } from './profiles.controller';
import { ProfilesService } from './profiles.service';
import { SocialSyncModule } from '../social-sync/social-sync.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      User,
      SocialHandle,
      ProfileLink,
      ProfileAttachment,
      ProfileMedia,
      Follow,
      ProfileLike,
      ProfileShare,
      Notification,
      Message,
    ]),
    SocialSyncModule,
  ],
  controllers: [ProfilesController],
  providers: [ProfilesService],
  exports: [ProfilesService],
})
export class ProfilesModule {}
