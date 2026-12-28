import { Controller, Get, Post, Param, Query, UseGuards, Req } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery, ApiParam } from '@nestjs/swagger';
import { DashboardService } from './dashboard.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@ApiTags('Dashboard & Search')
@Controller()
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('dashboard')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get Dashboard Feed (Pinned Account + Trending Topics + Collaborations)' })
  getDashboard(@Req() req: any) {
    return this.dashboardService.getDashboard(req.user.userId);
  }

  @Post('opportunities/:id/apply')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Apply to a Collaboration Opportunity' })
  @ApiParam({ name: 'id', example: 'opp_1' })
  applyToOpportunity(@Req() req: any, @Param('id') id: string) {
    return this.dashboardService.applyToOpportunity(req.user.userId, id);
  }

  @Get('search')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Global Search (Creators & Trending Topics)' })
  @ApiQuery({ name: 'q', required: false, example: 'ai' })
  search(@Req() req: any, @Query('q') q?: string) {
    return this.dashboardService.globalSearch(req.user.userId, q);
  }
}
