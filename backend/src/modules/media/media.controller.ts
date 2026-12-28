import {
  Controller,
  Post,
  Delete,
  Param,
  Body,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  Req,
  BadRequestException,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { existsSync, mkdirSync } from 'fs';
import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
  ApiConsumes,
  ApiBody,
  ApiParam,
} from '@nestjs/swagger';
import { MediaService } from './media.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../auth/optional-jwt-auth.guard';

function makeStorage(subDir: string) {
  const dest = join(process.cwd(), 'uploads', subDir);
  if (!existsSync(dest)) mkdirSync(dest, { recursive: true });
  return diskStorage({
    destination: dest,
    filename: (_req, file, cb) => {
      const unique = `${Date.now()}-${Math.round(Math.random() * 1e6)}`;
      cb(null, `${unique}${extname(file.originalname)}`);
    },
  });
}

@ApiTags('Uploads & Media')
@Controller()
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  @Post('uploads/avatar')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Upload Profile Avatar (JPG/PNG)' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: {
        file: { type: 'string', format: 'binary' },
      },
    },
  })
  @UseInterceptors(FileInterceptor('file', { storage: makeStorage('avatars') }))
  uploadAvatar(@Req() req: any, @UploadedFile() file: Express.Multer.File) {
    if (!file) throw new BadRequestException('File is required.');
    return this.mediaService.saveAvatar(req.user.userId, file);
  }

  @Post('uploads/attachment')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Upload Media Kit / PDF Attachment' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: {
        file: { type: 'string', format: 'binary' },
        fileType: { type: 'string', example: 'PDF' },
        description: { type: 'string', example: '2026 Media Kit & Rate Card' },
      },
    },
  })
  @UseInterceptors(
    FileInterceptor('file', { storage: makeStorage('attachments') }),
  )
  uploadAttachment(
    @Req() req: any,
    @UploadedFile() file: Express.Multer.File,
    @Body() body: { fileType?: string; description?: string },
  ) {
    if (!file) throw new BadRequestException('File is required.');
    return this.mediaService.saveAttachment(req.user.userId, file, body);
  }

  @Post('uploads/media')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Upload Showcase Photo or Reel' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: {
        file: { type: 'string', format: 'binary' },
        type: { type: 'string', enum: ['reel', 'photo'], example: 'reel' },
        title: { type: 'string', example: 'Editorial Campaign Reel' },
        caption: { type: 'string', example: 'Behind the scenes shoot' },
        duration: { type: 'string', example: '0:30' },
      },
    },
  })
  @UseInterceptors(FileInterceptor('file', { storage: makeStorage('media') }))
  uploadMedia(
    @Req() req: any,
    @UploadedFile() file: Express.Multer.File,
    @Body()
    body: {
      type?: 'photo' | 'reel';
      title?: string;
      caption?: string;
      duration?: string;
    },
  ) {
    if (!file) throw new BadRequestException('File is required.');
    return this.mediaService.saveMedia(req.user.userId, file, body);
  }

  @Delete('uploads/media/:mediaId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete Photo or Reel' })
  deleteMedia(@Req() req: any, @Param('mediaId') mediaId: string) {
    return this.mediaService.deleteMedia(
      req.user.userId,
      mediaId,
      req.user.role,
    );
  }

  @Post('media/:mediaId/like')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Toggle Media (Reel / Photo) Like' })
  @ApiParam({ name: 'mediaId', example: 'med_reel_1' })
  toggleLike(@Req() req: any, @Param('mediaId') mediaId: string) {
    return this.mediaService.toggleMediaLike(req.user.userId, mediaId);
  }

  @Post('media/:mediaId/view')
  @UseGuards(OptionalJwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Record Media View' })
  @ApiParam({ name: 'mediaId', example: 'med_reel_1' })
  recordView(@Param('mediaId') mediaId: string) {
    return this.mediaService.recordMediaView(mediaId);
  }
}
