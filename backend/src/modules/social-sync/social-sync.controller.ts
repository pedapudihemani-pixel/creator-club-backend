import { Controller, Post, Body, Param, UseGuards, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { SocialSyncService } from './social-sync.service';

@ApiTags('Social Sync')
@Controller('social')
export class SocialSyncController {
  constructor(private readonly socialSyncService: SocialSyncService) {}

  @Post('sync')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async syncMySocials(
    @Req() req: any,
    @Body() body?: { instagramToken?: string; facebookToken?: string },
  ) {
    return this.socialSyncService.syncUserSocials(req.user.userId, body);
  }

  @Post('sync/:userId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async syncUserSocials(@Param('userId') userId: string) {
    return this.socialSyncService.syncUserSocials(userId);
  }
}
