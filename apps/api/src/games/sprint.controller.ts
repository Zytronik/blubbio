import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags, ApiUnauthorizedResponse } from '@nestjs/swagger';
import type { SessionUser } from '@blubbio/shared';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { SprintLeaderboardResponse } from './dto/sprint-leaderboard.response';
import { SprintBestsService } from './sprint-bests.service';

@ApiTags('sprint')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Not logged in' })
@UseGuards(JwtAuthGuard)
@Controller('sprint')
export class SprintController {
  constructor(private readonly sprintBests: SprintBestsService) {}

  @Get('leaderboard')
  leaderboard(@CurrentUser() user: SessionUser): Promise<SprintLeaderboardResponse> {
    return this.sprintBests.leaderboard(user);
  }
}
