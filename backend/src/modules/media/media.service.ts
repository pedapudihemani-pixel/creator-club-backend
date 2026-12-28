import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { v4 as uuidv4 } from 'uuid';
import {
  User,
  ProfileAttachment,
  ProfileMedia,
  MediaLike,
} from '../../entities';

function formatBytes(bytes: number): string {
  if (!bytes || bytes < 1024) return `${bytes || 0} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

@Injectable()
export class MediaService {
  constructor(
    @InjectRepository(User) private readonly userRepo: Repository<User>,
    @InjectRepository(ProfileAttachment)
    private readonly attachmentRepo: Repository<ProfileAttachment>,
    @InjectRepository(ProfileMedia)
    private readonly mediaRepo: Repository<ProfileMedia>,
    @InjectRepository(MediaLike)
    private readonly mediaLikeRepo: Repository<MediaLike>,
    private readonly configService: ConfigService,
  ) {}

  private buildFileUrl(subDir: string, filename: string): string {
    const base =
      this.configService.get<string>('APP_BASE_URL') || 'http://localhost:3000';
    return `${base.replace(/\/$/, '')}/uploads/${subDir}/${filename}`;
  }

  async saveAvatar(userId: string, file: Express.Multer.File) {
    const avatarUrl = this.buildFileUrl('avatars', file.filename);
    await this.userRepo.update({ id: userId }, { avatarUrl });
    return { avatarUrl };
  }

  async saveAttachment(
    userId: string,
    file: Express.Multer.File,
    body: { fileType?: string; description?: string },
  ) {
    const ext = (file.originalname.split('.').pop() || 'PDF').toUpperCase();
    const attachment = this.attachmentRepo.create({
      id: `att_${uuidv4().replace(/-/g, '').slice(0, 10)}`,
      userId,
      fileName: file.originalname,
      fileType: body?.fileType || ext,
      fileSize: formatBytes(file.size),
      fileUrl: this.buildFileUrl('attachments', file.filename),
      description: body?.description || '',
    });
    await this.attachmentRepo.save(attachment);

    return {
      id: attachment.id,
      fileName: attachment.fileName,
      fileType: attachment.fileType,
      fileSize: attachment.fileSize,
      fileUrl: attachment.fileUrl,
      description: attachment.description,
    };
  }

  async saveMedia(
    userId: string,
    file: Express.Multer.File,
    body: {
      type?: 'photo' | 'reel';
      title?: string;
      caption?: string;
      duration?: string;
    },
  ) {
    const inferredType: 'photo' | 'reel' =
      body?.type === 'reel' || file.mimetype.startsWith('video/')
        ? 'reel'
        : 'photo';
    const url = this.buildFileUrl('media', file.filename);

    const media = this.mediaRepo.create({
      id: `med_${inferredType}_${uuidv4().replace(/-/g, '').slice(0, 8)}`,
      userId,
      type: inferredType,
      mediaUrl: url,
      thumbnailUrl: url,
      title: body?.title || file.originalname,
      caption: body?.caption || '',
      duration: inferredType === 'reel' ? body?.duration || '0:30' : null,
      exactLikes: 0,
      exactViews: 0,
    });
    await this.mediaRepo.save(media);

    return {
      id: media.id,
      type: media.type,
      mediaUrl: media.mediaUrl,
      thumbnailUrl: media.thumbnailUrl,
      title: media.title,
      caption: media.caption,
      exactLikes: media.exactLikes,
      exactViews: media.exactViews,
      duration: media.duration,
    };
  }

  async deleteMedia(userId: string, mediaId: string, role: string) {
    const media = await this.mediaRepo.findOne({ where: { id: mediaId } });
    if (!media) throw new NotFoundException('Media item not found.');
    if (media.userId !== userId && role !== 'admin') {
      throw new ForbiddenException('You can only delete your own media.');
    }
    await this.mediaRepo.remove(media);
    return { __customResponse: true, message: 'Media deleted successfully.' };
  }

  async toggleMediaLike(userId: string, mediaId: string) {
    const media = await this.mediaRepo.findOne({ where: { id: mediaId } });
    if (!media) throw new NotFoundException('Media item not found.');

    const existing = await this.mediaLikeRepo.findOne({
      where: { userId, mediaId },
    });

    let isLiked: boolean;
    if (existing) {
      await this.mediaLikeRepo.remove(existing);
      media.exactLikes = Math.max(0, Number(media.exactLikes) - 1);
      isLiked = false;
    } else {
      await this.mediaLikeRepo.save(
        this.mediaLikeRepo.create({ userId, mediaId }),
      );
      media.exactLikes = Number(media.exactLikes) + 1;
      isLiked = true;
    }

    await this.mediaRepo.update(
      { id: media.id },
      { exactLikes: media.exactLikes },
    );

    return { isLiked, exactLikes: media.exactLikes };
  }

  async recordMediaView(mediaId: string) {
    const media = await this.mediaRepo.findOne({ where: { id: mediaId } });
    if (!media) throw new NotFoundException('Media item not found.');
    media.exactViews = Number(media.exactViews) + 1;
    await this.mediaRepo.update(
      { id: media.id },
      { exactViews: media.exactViews },
    );
    return { exactViews: media.exactViews };
  }
}
