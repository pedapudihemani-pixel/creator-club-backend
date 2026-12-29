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
      useFactory: async (config: ConfigService) => {
        const dbType = (config.get<string>('DB_TYPE') || 'sqljs').toLowerCase();

        if (dbType === 'mysql') {
          const host = config.get<string>('DB_HOST') || '127.0.0.1';
          const port = Number(config.get<string>('DB_PORT') || 3306);
          const username = config.get<string>('DB_USERNAME') || 'root';
          const password = config.get<string>('DB_PASSWORD') || '';
          const database = config.get<string>('DB_DATABASE') || 'creator_club';

          const mysql = require('mysql2/promise');
          const conn = await mysql.createConnection({ host, port, user: username, password });
          await conn.query(`CREATE DATABASE IF NOT EXISTS \`${database}\``);
          await conn.end();

          return {
            type: 'mysql' as const,
            host,
            port,
            username,
            password,
            database,
            entities: ALL_ENTITIES,
            synchronize: true,
            charset: 'utf8mb4',
          };
        }

        const dbPath = config.get<string>('DATABASE_PATH') || 'data/creator-club.sqlite';
        const dir = join(process.cwd(), 'data');
        if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
        return {
          type: 'sqljs' as const,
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
