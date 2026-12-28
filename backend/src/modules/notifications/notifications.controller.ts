import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Query,
  Body,
  UseGuards,
  Req,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery, ApiParam } from '@nestjs/swagger';
import { NotificationsService } from './notifications.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@ApiTags('Notifications')
@Controller('notifications')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get()
  @ApiOperation({ summary: 'Get Notifications' })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 30 })
  getNotifications(
    @Req() req: any,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.notificationsService.getNotifications(
      req.user.userId,
      Number(page) || 1,
      Number(limit) || 30,
    );
  }

  @Patch('read-all')
  @ApiOperation({ summary: 'Mark All Notifications Read' })
  markAllRead(@Req() req: any) {
    return this.notificationsService.markAllRead(req.user.userId);
  }

  @Patch(':id/read')
  @ApiOperation({ summary: 'Mark Single Notification Read' })
  @ApiParam({ name: 'id', example: 'ntf_1' })
  markRead(@Req() req: any, @Param('id') id: string) {
    return this.notificationsService.markRead(req.user.userId, id);
  }

  @Post(':id/respond')
  @ApiOperation({ summary: 'Accept or Reject a Follow Request Notification' })
  @ApiParam({ name: 'id', example: 'ntf_1' })
  respond(
    @Req() req: any,
    @Param('id') id: string,
    @Body() body: { action: 'accept' | 'reject' },
  ) {
    return this.notificationsService.respondToFollowRequest(
      req.user.userId,
      id,
      body?.action,
    );
  }
}
