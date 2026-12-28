import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Query,
  Body,
  UseGuards,
  UseInterceptors,
  UploadedFile,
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
import { AdminService } from './admin.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AdminGuard } from '../auth/admin.guard';

function adminMediaStorage() {
  const dest = join(process.cwd(), 'uploads', 'media');
  if (!existsSync(dest)) mkdirSync(dest, { recursive: true });
  return diskStorage({
    destination: dest,
    filename: (_req, file, cb) => {
      const unique = `${Date.now()}-${Math.round(Math.random() * 1e6)}`;
      cb(null, `${unique}${extname(file.originalname)}`);
    },
  });
}

function adminAvatarStorage() {
  const dest = join(process.cwd(), 'uploads', 'avatars');
  if (!existsSync(dest)) mkdirSync(dest, { recursive: true });
  return diskStorage({
    destination: dest,
    filename: (_req, file, cb) => {
      const unique = `${Date.now()}-${Math.round(Math.random() * 1e6)}`;
      cb(null, `${unique}${extname(file.originalname) || '.jpg'}`);
    },
  });
}

@ApiTags('Admin Panel APIs')
@Controller('admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Admin Login' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['identifier', 'password'],
      properties: {
        identifier: { type: 'string', example: 'admin@creatorclub.app' },
        password: { type: 'string', example: 'Admin@123' },
      },
    },
  })
  login(@Body() body: { identifier: string; password: string }) {
    return this.adminService.adminLogin(body.identifier, body.password);
  }

  @Get('stats')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get Admin Dashboard KPIs & Analytics' })
  getStats() {
    return this.adminService.getStats();
  }

  @Get('creators')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List & Filter All Creators' })
  listCreators(
    @Query('q') q?: string,
    @Query('category') category?: string,
    @Query('verified') verified?: string,
    @Query('status') status?: string,
  ) {
    return this.adminService.listCreators(q, category, verified, status);
  }

  @Post('creators')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create New Creator Account' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['fullName', 'username', 'email'],
      properties: {
        fullName: { type: 'string', example: 'Devika Menon' },
        username: { type: 'string', example: 'devika' },
        email: { type: 'string', example: 'devika@creatorclub.app' },
        phone: { type: 'string', example: '+91 98450 77881' },
        password: { type: 'string', example: 'password123' },
        category: { type: 'string', example: 'Business' },
        headline: { type: 'string', example: 'Creator Monetization Advisor' },
        location: { type: 'string', example: 'Bengaluru, India' },
        bio: { type: 'string', example: 'Scaling creator-led businesses.' },
        followersCount: { type: 'number', example: 24500 },
        isVerified: { type: 'boolean', example: true },
        tags: { type: 'array', items: { type: 'string' }, example: ['Business', 'Keynote'] },
      },
    },
  })
  createCreator(@Body() body: any) {
    return this.adminService.createCreator(body);
  }

  @Patch('creators/:id')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update Creator Profile / Verify / Suspend' })
  @ApiParam({ name: 'id', example: 'usr_hemani' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        fullName: { type: 'string', example: 'Hemani' },
        headline: { type: 'string', example: 'Luxury Creator & Brand Founder' },
        category: { type: 'string', example: 'Influencer' },
        isVerified: { type: 'boolean', example: true },
        isActive: { type: 'boolean', example: true },
        followersCount: { type: 'number', example: 15000 },
      },
    },
  })
  updateCreator(@Param('id') id: string, @Body() body: any) {
    return this.adminService.updateCreator(id, body);
  }

  @Delete('creators/:id')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete Creator Account' })
  deleteCreator(@Param('id') id: string) {
    return this.adminService.deleteCreator(id);
  }

  @Get('topics')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List All Trending Topics' })
  listTopics() {
    return this.adminService.listTopics();
  }

  @Post('topics')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create Trending Topic' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['title', 'tag'],
      properties: {
        title: { type: 'string', example: 'Creator Brand Launches' },
        tag: { type: 'string', example: '#CreatorBrandLaunches' },
        domain: { type: 'string', example: 'Business' },
        connectCategory: { type: 'string', example: 'Founder' },
        postsCount: { type: 'number', example: 840 },
        creatorsCount: { type: 'number', example: 210 },
        likesCount: { type: 'number', example: 14200 },
      },
    },
  })
  createTopic(@Body() body: any) {
    return this.adminService.createTopic(body);
  }

  @Patch('topics/:id')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update Trending Topic' })
  updateTopic(@Param('id') id: string, @Body() body: any) {
    return this.adminService.updateTopic(id, body);
  }

  @Delete('topics/:id')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete Trending Topic' })
  deleteTopic(@Param('id') id: string) {
    return this.adminService.deleteTopic(id);
  }

  @Get('media')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List All Uploaded Media' })
  listMedia() {
    return this.adminService.listMedia();
  }

  @Post('media/upload')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiBearerAuth()
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Upload Video (MP4) or Photo for a Creator' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file', 'userId'],
      properties: {
        file: { type: 'string', format: 'binary' },
        userId: { type: 'string', example: 'usr_hemani' },
        type: { type: 'string', enum: ['reel', 'photo'], example: 'reel' },
        title: { type: 'string', example: 'Studio Editorial Reel' },
        caption: { type: 'string', example: 'Behind the scenes of our shoot.' },
        duration: { type: 'string', example: '0:30' },
        thumbnailUrl: {
          type: 'string',
          example: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=600&q=80',
        },
      },
    },
  })
  @UseInterceptors(
    FileInterceptor('file', {
      storage: adminMediaStorage(),
      limits: { fileSize: 100 * 1024 * 1024 },
    }),
  )
  uploadMedia(
    @UploadedFile() file: Express.Multer.File,
    @Body() body: any,
  ) {
    return this.adminService.createMedia(body, file);
  }

  @Post('media')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Add Video or Photo by URL for a Creator' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['userId', 'mediaUrl'],
      properties: {
        userId: { type: 'string', example: 'usr_hemani' },
        type: { type: 'string', enum: ['reel', 'photo'], example: 'reel' },
        mediaUrl: {
          type: 'string',
          example: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
        },
        thumbnailUrl: {
          type: 'string',
          example: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=600&q=80',
        },
        title: { type: 'string', example: 'Luxury Campaign Preview' },
        caption: { type: 'string', example: 'Shot on location in Hyderabad.' },
        duration: { type: 'string', example: '0:15' },
      },
    },
  })
  createMedia(@Body() body: any) {
    return this.adminService.createMedia(body);
  }

  @Delete('media/:id')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete Media Item' })
  deleteMedia(@Param('id') id: string) {
    return this.adminService.deleteMedia(id);
  }

  @Get('notifications')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List Recent Platform Notifications' })
  listNotifications() {
    return this.adminService.listNotifications();
  }

  @Post('notifications/broadcast')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Broadcast System Notification to Creators' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['title', 'message'],
      properties: {
        targetUserId: { type: 'string', example: 'all' },
        type: { type: 'string', enum: ['system', 'inquiry'], example: 'system' },
        title: { type: 'string', example: 'Featured Creator Applications Open' },
        message: { type: 'string', example: 'Submit your media kit to get featured on the Creator Club home feed.' },
      },
    },
  })
  broadcastNotification(@Body() body: any) {
    return this.adminService.broadcastNotification(body);
  }

  // ── Collaborations & Opportunities ────────────────────────────────────────

  @Post('creators/upload-avatar')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiBearerAuth()
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Upload Creator Profile Avatar Image' })
  @UseInterceptors(
    FileInterceptor('file', {
      storage: adminAvatarStorage(),
      limits: { fileSize: 10 * 1024 * 1024 },
    }),
  )
  uploadCreatorAvatar(
    @UploadedFile() file: Express.Multer.File,
    @Body() body: { creatorId?: string },
  ) {
    return this.adminService.uploadCreatorAvatar(file, body?.creatorId);
  }

  @Get('opportunities')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List All Collaboration Opportunities with Applicants' })
  listOpportunities() {
    return this.adminService.listOpportunities();
  }

  @Post('opportunities')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create New Collaboration Opportunity' })
  createOpportunity(@Body() body: any) {
    return this.adminService.createOpportunity(body);
  }

  @Patch('opportunities/:id')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update Collaboration Opportunity' })
  updateOpportunity(@Param('id') id: string, @Body() body: any) {
    return this.adminService.updateOpportunity(id, body);
  }

  @Delete('opportunities/:id')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete Collaboration Opportunity' })
  deleteOpportunity(@Param('id') id: string) {
    return this.adminService.deleteOpportunity(id);
  }

  @Post('opportunities/:id/applicants/:userId')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Approve or Reject a Creator Application' })
  updateApplicantStatus(
    @Param('id') id: string,
    @Param('userId') userId: string,
    @Body() body: { status: 'approved' | 'rejected' },
  ) {
    return this.adminService.updateApplicantStatus(id, userId, body?.status);
  }
}
