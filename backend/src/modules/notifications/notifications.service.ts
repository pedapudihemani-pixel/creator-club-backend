import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { Notification, Follow, User } from '../../entities';
import { computeInitials } from '../../common/profile.serializer';
import { SocialSyncService } from '../social-sync/social-sync.service';
import { PushService } from '../push/push.service';

@Injectable()
export class NotificationsService {
  constructor(
    @InjectRepository(Notification)
    private readonly notificationRepo: Repository<Notification>,
    @InjectRepository(Follow)
    private readonly followRepo: Repository<Follow>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    private readonly socialSyncService: SocialSyncService,
    private readonly pushService: PushService,
  ) {}

  async getNotifications(userId: string, page = 1, limit = 30) {
    const safePage = Math.max(1, Number(page) || 1);
    const safeLimit = Math.min(100, Math.max(1, Number(limit) || 30));

    const [items, unreadCount] = await Promise.all([
      this.notificationRepo.find({
        where: { userId },
        order: { createdAt: 'DESC' },
        skip: (safePage - 1) * safeLimit,
        take: safeLimit,
      }),
      this.notificationRepo.count({ where: { userId, isRead: false } }),
    ]);

    return {
      unreadCount,
      items: items.map((n) => ({
        id: n.id,
        type: n.type,
        title: n.title,
        prefixText: n.prefixText,
        actorId: n.actorId,
        actorName: n.actorName,
        message: n.message,
        metaText: n.metaText,
        avatarInitials: n.avatarInitials,
        avatarUrl: n.avatarUrl,
        relatedProfileId: n.relatedProfileId,
        actionStatus: n.actionStatus ?? null,
        isRead: Boolean(n.isRead),
        createdAt:
          n.createdAt instanceof Date
            ? n.createdAt.toISOString()
            : new Date(n.createdAt || Date.now()).toISOString(),
      })),
    };
  }

  async respondToFollowRequest(
    userId: string,
    notificationId: string,
    action: 'accept' | 'reject',
  ) {
    if (action !== 'accept' && action !== 'reject') {
      throw new BadRequestException('Action must be "accept" or "reject".');
    }

    const notification = await this.notificationRepo.findOne({
      where: { id: notificationId, userId },
    });
    if (!notification) {
      throw new NotFoundException('Notification not found.');
    }
    if (notification.type !== 'follow_request' || !notification.actorId) {
      throw new BadRequestException('This notification is not a follow request.');
    }

    const requesterId = notification.actorId;
    const [targetUser, follow] = await Promise.all([
      this.userRepo.findOne({ where: { id: userId } }),
      this.followRepo.findOne({
        where: { followerId: requesterId, followingId: userId },
      }),
    ]);

    if (action === 'accept') {
      if (follow) {
        follow.status = 'accepted';
        await this.followRepo.save(follow);
      } else {
        await this.followRepo.save(
          this.followRepo.create({
            followerId: requesterId,
            followingId: userId,
            status: 'accepted',
          }),
        );
      }

      notification.actionStatus = 'accepted';
      notification.isRead = true;
      notification.message = ' is now following your Creator Club profile.';
      await this.notificationRepo.save(notification);

      await Promise.all([
        this.socialSyncService.recalculateUserRealCounts(userId),
        this.socialSyncService.recalculateUserRealCounts(requesterId),
      ]);

      if (targetUser) {
        await this.notificationRepo.save(
          this.notificationRepo.create({
            id: `ntf_${uuidv4().replace(/-/g, '').slice(0, 10)}`,
            userId: requesterId,
            actorId: targetUser.id,
            type: 'follow',
            actionStatus: 'accepted',
            title: `${targetUser.fullName} accepted your follow request.`,
            prefixText: null,
            actorName: targetUser.fullName,
            message: ' accepted your follow request!',
            metaText: `@${targetUser.username}`,
            avatarInitials: computeInitials(targetUser.fullName),
            avatarUrl: targetUser.avatarUrl,
            relatedProfileId: targetUser.id,
            isRead: false,
          }),
        );

        this.pushService
          .sendToUser(
            requesterId,
            'Follow Request Accepted',
            `${targetUser.fullName} accepted your follow request!`,
            { type: 'follow', relatedProfileId: targetUser.id },
          )
          .catch(() => null);
      }
    } else {
      if (follow) {
        await this.followRepo.remove(follow);
      }
      notification.actionStatus = 'rejected';
      notification.isRead = true;
      notification.message = ' follow request was declined.';
      await this.notificationRepo.save(notification);
    }

    const unreadCount = await this.notificationRepo.count({
      where: { userId, isRead: false },
    });

    return {
      id: notification.id,
      actionStatus: notification.actionStatus,
      unreadCount,
    };
  }

  async markRead(userId: string, notificationId: string) {
    const notification = await this.notificationRepo.findOne({
      where: { id: notificationId, userId },
    });
    if (!notification) {
      throw new NotFoundException('Notification not found.');
    }
    notification.isRead = true;
    await this.notificationRepo.save(notification);
    const unreadCount = await this.notificationRepo.count({
      where: { userId, isRead: false },
    });
    return { unreadCount };
  }

  async markAllRead(userId: string) {
    await this.notificationRepo.update(
      { userId, isRead: false },
      { isRead: true },
    );
    return { unreadCount: 0 };
  }
}
