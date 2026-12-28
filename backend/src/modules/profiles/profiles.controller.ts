import {
  Controller,
  Get,
  Put,
  Post,
  Param,
  Query,
  Body,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  Req,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { existsSync, mkdirSync } from 'fs';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery, ApiParam, ApiBody, ApiConsumes } from '@nestjs/swagger';
import { ProfilesService } from './profiles.service';
import { UpdateProfileDto, ShareProfileDto } from './dto/profile.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../auth/optional-jwt-auth.guard';

function avatarStorage() {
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

@ApiTags('Profiles & Social')
@Controller('profiles')
export class ProfilesController {
  constructor(private readonly profilesService: ProfilesService) {}

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get My Full CreatorProfile' })
  getMe(@Req() req: any) {
    return this.profilesService.getMyProfile(req.user.userId);
  }

  @Put('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update My CreatorProfile' })
  updateMe(@Req() req: any, @Body() dto: UpdateProfileDto) {
    return this.profilesService.updateMyProfile(req.user.userId, dto);
  }

  @Post('me/avatar')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Upload Profile Avatar Image (Gallery / Camera)' })
  @UseInterceptors(
    FileInterceptor('file', {
      storage: avatarStorage(),
      limits: { fileSize: 10 * 1024 * 1024 },
    }),
  )
  uploadAvatar(@Req() req: any, @UploadedFile() file: Express.Multer.File) {
    return this.profilesService.updateMyAvatar(req.user.userId, file);
  }

  @Post('me/fcm-token')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Register or Clear Device FCM Push Token' })
  updateFcmToken(
    @Req() req: any,
    @Body() body: { fcmToken?: string | null },
  ) {
    return this.profilesService.updateFcmToken(
      req.user.userId,
      body?.fcmToken ?? null,
    );
  }

  @Get()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Connect Directory (Filter & Search Creators)' })
  @ApiQuery({ name: 'q', required: false, example: 'luxury' })
  @ApiQuery({ name: 'category', required: false, example: 'Influencer' })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 20 })
  getDirectory(
    @Req() req: any,
    @Query('q') q?: string,
    @Query('category') category?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.profilesService.getDirectory(
      req.user.userId,
      q,
      category,
      Number(page) || 1,
      Number(limit) || 20,
    );
  }

  @Get(':idOrUsername')
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({ summary: 'Get Public Single Profile by ID or Username' })
  @ApiParam({ name: 'idOrUsername', example: 'hemani' })
  getPublicProfile(@Param('idOrUsername') idOrUsername: string, @Req() req: any) {
    return this.profilesService.getPublicProfile(
      idOrUsername,
      req.user?.userId || null,
    );
  }

  @Post(':profileId/follow')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Toggle Follow / Unfollow Creator' })
  @ApiParam({ name: 'profileId', example: 'usr_ananya' })
  toggleFollow(@Req() req: any, @Param('profileId') profileId: string) {
    return this.profilesService.toggleFollow(req.user.userId, profileId);
  }

  @Get(':profileId/followers')
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({ summary: 'Get Followers List' })
  getFollowers(
    @Param('profileId') profileId: string,
    @Req() req: any,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.profilesService.getFollowers(
      profileId,
      req.user?.userId || null,
      Number(page) || 1,
      Number(limit) || 20,
    );
  }

  @Get(':profileId/following')
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({ summary: 'Get Following List' })
  getFollowing(
    @Param('profileId') profileId: string,
    @Req() req: any,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.profilesService.getFollowing(
      profileId,
      req.user?.userId || null,
      Number(page) || 1,
      Number(limit) || 20,
    );
  }

  @Post(':profileId/like')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Toggle Profile Like' })
  @ApiParam({ name: 'profileId', example: 'usr_meera' })
  toggleLike(@Req() req: any, @Param('profileId') profileId: string) {
    return this.profilesService.toggleLike(req.user.userId, profileId);
  }

  @Post(':profileId/share')
  @UseGuards(OptionalJwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Record Profile Share' })
  @ApiParam({ name: 'profileId', example: 'usr_hemani' })
  recordShare(
    @Param('profileId') profileId: string,
    @Req() req: any,
    @Body() dto: ShareProfileDto,
  ) {
    return this.profilesService.recordShare(
      profileId,
      req.user?.userId || null,
      dto,
    );
  }

  @Get(':profileId/messages')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get Direct Chat Messages with Creator' })
  @ApiParam({ name: 'profileId', example: 'usr_ananya' })
  getMessages(@Req() req: any, @Param('profileId') profileId: string) {
    return this.profilesService.getMessages(req.user.userId, profileId);
  }

  @Post(':profileId/message')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Send Direct Chat Message to Creator' })
  @ApiParam({ name: 'profileId', example: 'usr_ananya' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['message'],
      properties: {
        message: {
          type: 'string',
          example: 'Hi! Would love to collaborate on our upcoming campaign.',
        },
      },
    },
  })
  sendMessage(
    @Req() req: any,
    @Param('profileId') profileId: string,
    @Body() body: { message: string },
  ) {
    return this.profilesService.sendMessage(
      req.user.userId,
      profileId,
      body?.message || '',
    );
  }
}
