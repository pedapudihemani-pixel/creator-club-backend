import {
  Injectable,
  ConflictException,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import {
  User,
  SocialHandle,
  ProfileLink,
  ProfileAttachment,
  ProfileMedia,
  Notification,
} from '../../entities';
import {
  RegisterDto,
  LoginDto,
  ForgotPasswordDto,
  ResetPasswordDto,
  ChangePasswordDto,
  RefreshTokenDto,
} from './dto/auth.dto';
import { serializeCreatorProfile } from '../../common/profile.serializer';
import { SocialSyncService } from '../social-sync/social-sync.service';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User) private readonly userRepo: Repository<User>,
    @InjectRepository(SocialHandle)
    private readonly socialRepo: Repository<SocialHandle>,
    @InjectRepository(ProfileLink)
    private readonly linkRepo: Repository<ProfileLink>,
    @InjectRepository(ProfileAttachment)
    private readonly attachmentRepo: Repository<ProfileAttachment>,
    @InjectRepository(ProfileMedia)
    private readonly mediaRepo: Repository<ProfileMedia>,
    @InjectRepository(Notification)
    private readonly notificationRepo: Repository<Notification>,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly socialSyncService: SocialSyncService,
  ) {}

  private async generateTokens(user: User, rememberMe = true) {
    const payload = { sub: user.id, username: user.username, role: user.role };
    const accessToken = await this.jwtService.signAsync(payload, {
      secret:
        this.configService.get<string>('JWT_SECRET') ||
        'creator-club-super-secret-jwt-key-2026',
      expiresIn: this.configService.get<string>('JWT_EXPIRES_IN') || '7d',
    });

    const refreshToken = await this.jwtService.signAsync(payload, {
      secret:
        this.configService.get<string>('JWT_REFRESH_SECRET') ||
        'creator-club-super-secret-refresh-key-2026',
      expiresIn: rememberMe
        ? this.configService.get<string>('JWT_REFRESH_EXPIRES_IN') || '30d'
        : '1d',
    });

    user.refreshTokenHash = await bcrypt.hash(refreshToken, 8);
    await this.userRepo.save(user);

    return { accessToken, refreshToken };
  }

  private async loadFullUser(userId: string): Promise<User> {
    return this.userRepo.findOne({
      where: { id: userId },
      relations: ['socialHandles', 'links', 'attachments', 'mediaItems'],
    });
  }

  async register(dto: RegisterDto) {
    const cleanUsername = dto.username.trim().toLowerCase().replace(/^@/, '');
    const cleanEmail = dto.email.trim().toLowerCase();

    const existingUsername = await this.userRepo.findOne({
      where: { username: cleanUsername },
    });
    if (existingUsername) {
      throw new ConflictException({
        message: 'An account with this email or username already exists.',
        errors: { username: 'Already taken' },
      });
    }

    const existingEmail = await this.userRepo.findOne({
      where: { email: cleanEmail },
    });
    if (existingEmail) {
      throw new ConflictException({
        message: 'An account with this email or username already exists.',
        errors: { email: 'Already registered' },
      });
    }

    const userId = `usr_${uuidv4().replace(/-/g, '').slice(0, 12)}`;
    const passwordHash = await bcrypt.hash(dto.password, 10);

    const user = this.userRepo.create({
      id: userId,
      fullName: dto.fullName.trim(),
      username: cleanUsername,
      email: cleanEmail,
      phone: dto.phone?.trim() || null,
      passwordHash,
      role: 'creator',
      isActive: true,
      category: dto.category?.trim() || 'Influencer',
      headline: dto.headline?.trim() || '',
      location: dto.location?.trim() || '',
      bio: dto.bio?.trim() || '',
      avatarUrl: dto.avatarUrl?.trim() || null,
      isVerified: false,
      rating: 0,
      reviewsCount: 0,
      followersCount: 0,
      followingCount: 0,
      likesCount: 0,
      sharesCount: 0,
      profileViewsCount: 0,
      engagementRate: 0,
      tags: dto.tags || [],
    });

    await this.userRepo.save(user);

    if (dto.socialHandles?.length) {
      const handles = dto.socialHandles.map((sh) =>
        this.socialRepo.create({
          id: `sh_${uuidv4().replace(/-/g, '').slice(0, 10)}`,
          userId,
          platform: sh.platform.toLowerCase(),
          handle: sh.handle,
          url: sh.url,
          exactCount: sh.exactCount ?? 0,
        }),
      );
      await this.socialRepo.save(handles);
      // Automatically pull real YouTube / Instagram / Facebook counts on register
      await this.socialSyncService.syncUserSocials(userId).catch(() => null);
    }

    if (dto.links?.length) {
      const links = dto.links.map((l, idx) =>
        this.linkRepo.create({
          id: `lnk_${uuidv4().replace(/-/g, '').slice(0, 10)}`,
          userId,
          title: l.title,
          subtitle: l.subtitle || '',
          url: l.url,
          sortOrder: idx + 1,
        }),
      );
      await this.linkRepo.save(links);
    }

    if (dto.attachments?.length) {
      const attachments = dto.attachments.map((a) =>
        this.attachmentRepo.create({
          id: `att_${uuidv4().replace(/-/g, '').slice(0, 10)}`,
          userId,
          fileName: a.fileName,
          fileType: a.fileType || 'PDF',
          fileSize: a.fileSize || '1.0 MB',
          fileUrl: a.fileUrl,
          description: a.description || '',
        }),
      );
      await this.attachmentRepo.save(attachments);
    }

    if (dto.mediaItems?.length) {
      const media = dto.mediaItems
        .filter((m) => m.mediaUrl?.trim())
        .map((m, idx) =>
          this.mediaRepo.create({
            id: `med_${uuidv4().replace(/-/g, '').slice(0, 10)}`,
            userId,
            type: m.type === 'reel' ? 'reel' : 'photo',
            mediaUrl: m.mediaUrl.trim(),
            thumbnailUrl: m.thumbnailUrl?.trim() || m.mediaUrl.trim(),
            title:
              m.title?.trim() ||
              (m.type === 'reel' ? `Reel ${idx + 1}` : `Work ${idx + 1}`),
            caption: m.caption?.trim() || '',
            exactLikes: 0,
            exactViews: 0,
            duration: null,
          }),
        );
      if (media.length > 0) {
        await this.mediaRepo.save(media);
      }
    }

    // Create welcome notification
    await this.notificationRepo.save(
      this.notificationRepo.create({
        id: `ntf_${uuidv4().replace(/-/g, '').slice(0, 10)}`,
        userId,
        actorId: null,
        type: 'system',
        title: `Welcome to Creator Club, ${user.fullName}!`,
        prefixText: null,
        actorName: 'Creator Club',
        message: `Your creatorclub.app/${user.username} profile is live. Start connecting with creators and brands.`,
        metaText: 'Just joined',
        avatarInitials: 'CC',
        avatarUrl: null,
        relatedProfileId: null,
        isRead: false,
      }),
    );

    const tokens = await this.generateTokens(user, true);
    const fullUser = await this.loadFullUser(userId);

    return {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      profile: serializeCreatorProfile(fullUser),
    };
  }

  async login(dto: LoginDto) {
    const raw = dto.identifier.trim();
    const lower = raw.toLowerCase().replace(/^@/, '');

    const user = await this.userRepo
      .createQueryBuilder('u')
      .where('LOWER(u.username) = :lower', { lower })
      .orWhere('LOWER(u.email) = :lower', { lower })
      .orWhere('u.phone = :raw', { raw })
      .getOne();

    if (!user) {
      throw new UnauthorizedException('Invalid credentials.');
    }

    if (!user.isActive) {
      throw new UnauthorizedException('Your account has been suspended. Contact support.');
    }

    const passwordValid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!passwordValid) {
      throw new UnauthorizedException('Invalid credentials.');
    }

    const tokens = await this.generateTokens(user, dto.rememberMe ?? true);
    const fullUser = await this.loadFullUser(user.id);

    return {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      profile: serializeCreatorProfile(fullUser),
    };
  }

  async forgotPassword(dto: ForgotPasswordDto) {
    const raw = dto.identifier.trim();
    const lower = raw.toLowerCase().replace(/^@/, '');

    const user = await this.userRepo
      .createQueryBuilder('u')
      .where('LOWER(u.username) = :lower', { lower })
      .orWhere('LOWER(u.email) = :lower', { lower })
      .orWhere('u.phone = :raw', { raw })
      .getOne();

    if (user) {
      const resetToken = Math.floor(100000 + Math.random() * 900000).toString();
      user.resetToken = resetToken;
      user.resetTokenExpiresAt = new Date(Date.now() + 30 * 60 * 1000);
      await this.userRepo.save(user);
      return {
        __customResponse: true,
        message: 'Password reset link sent.',
        data: { resetToken },
      };
    }

    return {
      __customResponse: true,
      message: 'Password reset link sent.',
    };
  }

  async resetPassword(dto: ResetPasswordDto) {
    const user = await this.userRepo.findOne({
      where: { resetToken: dto.token },
    });

    if (
      !user ||
      !user.resetTokenExpiresAt ||
      user.resetTokenExpiresAt.getTime() < Date.now()
    ) {
      throw new BadRequestException('Invalid or expired reset token.');
    }

    user.passwordHash = await bcrypt.hash(dto.newPassword, 10);
    user.resetToken = null;
    user.resetTokenExpiresAt = null;
    await this.userRepo.save(user);

    return {
      __customResponse: true,
      message: 'Password updated successfully.',
    };
  }

  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) {
      throw new UnauthorizedException('User not found.');
    }

    const matches = await bcrypt.compare(dto.currentPassword, user.passwordHash);
    if (!matches) {
      throw new BadRequestException('Current password is incorrect.');
    }

    user.passwordHash = await bcrypt.hash(dto.newPassword, 10);
    await this.userRepo.save(user);

    return {
      __customResponse: true,
      message: 'Password changed successfully.',
    };
  }

  async refresh(dto: RefreshTokenDto) {
    try {
      const payload = await this.jwtService.verifyAsync(dto.refreshToken, {
        secret:
          this.configService.get<string>('JWT_REFRESH_SECRET') ||
          'mygrid-club-super-secret-refresh-key-2026',
      });

      const user = await this.userRepo.findOne({ where: { id: payload.sub } });
      if (!user || !user.refreshTokenHash || !user.isActive) {
        throw new UnauthorizedException('Invalid refresh token.');
      }

      const valid = await bcrypt.compare(dto.refreshToken, user.refreshTokenHash);
      if (!valid) {
        throw new UnauthorizedException('Refresh token revoked or expired.');
      }

      return this.generateTokens(user, true);
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token.');
    }
  }

  async logout(userId: string) {
    await this.userRepo.update({ id: userId }, { refreshTokenHash: null });
    return {
      __customResponse: true,
      message: 'Logged out successfully.',
    };
  }
}
