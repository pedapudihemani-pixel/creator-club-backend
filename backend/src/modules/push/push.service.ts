import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { initializeApp, getApps, cert } from 'firebase-admin/app';
import { getMessaging } from 'firebase-admin/messaging';
import { existsSync, readFileSync } from 'fs';
import { join } from 'path';
import { User } from '../../entities';

@Injectable()
export class PushService implements OnModuleInit {
  private readonly logger = new Logger(PushService.name);
  private initialized = false;

  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
  ) {}

  onModuleInit() {
    if (getApps().length > 0) {
      this.initialized = true;
      return;
    }

    const serviceAccountPath =
      process.env.FIREBASE_SERVICE_ACCOUNT_PATH ||
      join(process.cwd(), 'firebase-service-account.json');

    if (!existsSync(serviceAccountPath)) {
      this.logger.warn(
        `Firebase service account not found at ${serviceAccountPath}. Push notifications disabled.`,
      );
      return;
    }

    try {
      const serviceAccount = JSON.parse(
        readFileSync(serviceAccountPath, 'utf8'),
      );
      initializeApp({
        credential: cert(serviceAccount),
      });
      this.initialized = true;
      this.logger.log(
        `Firebase Admin FCM initialized for project: ${serviceAccount.project_id}`,
      );
    } catch (err: any) {
      this.logger.error(
        `Failed to initialize Firebase Admin: ${err?.message || err}`,
      );
    }
  }

  async sendToUser(
    userId: string,
    title: string,
    body: string,
    data?: Record<string, string>,
  ): Promise<{ sent: number; failed: number }> {
    return this.sendToUsers([userId], title, body, data);
  }

  async sendToUsers(
    userIds: string[],
    title: string,
    body: string,
    data?: Record<string, string>,
  ): Promise<{ sent: number; failed: number }> {
    if (!this.initialized || !userIds.length) {
      return { sent: 0, failed: 0 };
    }

    const users = await this.userRepo.find({
      where: { id: In(userIds) },
      select: ['id', 'fcmToken'],
    });

    const tokenToUserId = new Map<string, string>();
    for (const u of users) {
      const token = (u.fcmToken || '').trim();
      if (token) tokenToUserId.set(token, u.id);
    }

    const tokens = Array.from(tokenToUserId.keys());
    if (tokens.length === 0) {
      return { sent: 0, failed: 0 };
    }

    let sent = 0;
    let failed = 0;

    // FCM sendEachForMulticast accepts up to 500 tokens per batch
    for (let i = 0; i < tokens.length; i += 500) {
      const batch = tokens.slice(i, i + 500);
      try {
        const response = await getMessaging().sendEachForMulticast({
          tokens: batch,
          notification: {
            title,
            body,
          },
          data: {
            ...(data || {}),
            title,
            body,
          },
          android: {
            priority: 'high',
            notification: {
              channelId: 'creator_club_high_importance',
              sound: 'default',
            },
          },
          apns: {
            payload: {
              aps: {
                sound: 'default',
              },
            },
          },
        });

        sent += response.successCount;
        failed += response.failureCount;

        // Clean up unregistered / invalid tokens automatically
        const staleUserIds: string[] = [];
        response.responses.forEach((res, idx) => {
          if (!res.success) {
            const code = res.error?.code || '';
            if (
              code === 'messaging/registration-token-not-registered' ||
              code === 'messaging/invalid-registration-token'
            ) {
              const uid = tokenToUserId.get(batch[idx]);
              if (uid) staleUserIds.push(uid);
            }
          }
        });
        if (staleUserIds.length > 0) {
          await this.userRepo.update(
            { id: In(staleUserIds) },
            { fcmToken: null },
          );
        }
      } catch (err: any) {
        this.logger.warn(`FCM multicast error: ${err?.message || err}`);
        failed += batch.length;
      }
    }

    this.logger.log(
      `FCM push "${title}" -> sent: ${sent}, failed: ${failed} (targets: ${userIds.length})`,
    );
    return { sent, failed };
  }
}
