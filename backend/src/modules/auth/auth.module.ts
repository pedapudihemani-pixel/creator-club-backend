import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ConfigModule, ConfigService } from '@nestjs/config';
import {
  User,
  SocialHandle,
  ProfileLink,
  ProfileAttachment,
  ProfileMedia,
  Notification,
} from '../../entities';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtStrategy } from './jwt.strategy';
import { SocialSyncModule } from '../social-sync/social-sync.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      User,
      SocialHandle,
      ProfileLink,
      ProfileAttachment,
      ProfileMedia,
      Notification,
    ]),
    PassportModule.register({ defaultStrategy: 'jwt' }),
    SocialSyncModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret:
          config.get<string>('JWT_SECRET') ||
          'creator-club-super-secret-jwt-key-2026',
        signOptions: {
          expiresIn: config.get<string>('JWT_EXPIRES_IN') || '7d',
        },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy],
  exports: [AuthService, JwtModule, PassportModule],
})
export class AuthModule {}
