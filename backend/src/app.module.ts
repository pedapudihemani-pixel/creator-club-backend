import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';
import { existsSync, mkdirSync } from 'fs';
import { ALL_ENTITIES } from './entities';
import { SeedService } from './database/seed.service';
import { AuthModule } from './modules/auth/auth.module';
import { ProfilesModule } from './modules/profiles/profiles.module';
import { MediaModule } from './modules/media/media.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { AdminModule } from './modules/admin/admin.module';
import { SocialSyncModule } from './modules/social-sync/social-sync.module';
import { PushModule } from './modules/push/push.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const dbPath = config.get<string>('DATABASE_PATH') || 'data/creator-club.sqlite';
        const dir = join(process.cwd(), 'data');
        if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
        return {
          type: 'sqljs',
          location: join(process.cwd(), dbPath),
          autoSave: true,
          entities: ALL_ENTITIES,
          synchronize: true,
        };
      },
    }),
    TypeOrmModule.forFeature(ALL_ENTITIES),
    ServeStaticModule.forRoot({
      rootPath: join(process.cwd(), 'uploads'),
      serveRoot: '/uploads',
    }),
    AuthModule,
    ProfilesModule,
    MediaModule,
    DashboardModule,
    NotificationsModule,
    AdminModule,
    SocialSyncModule,
    PushModule,
  ],
  providers: [SeedService],
})
export class AppModule {}
