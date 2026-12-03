import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags, ApiUnauthorizedResponse } from '@nestjs/swagger';
import type { SessionUser } from '@blubbio/shared';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { SprintLeaderboardResponse } from './dto/sprint-leaderboard.response';
import { GamesService } from './games.service';

@ApiTags('sprint')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Not logged in' })
@UseGuards(JwtAuthGuard)
@Controller('sprint')
export class SprintController {
  constructor(private readonly games: GamesService) {}

  /** The 50 fastest players' best sprints, and the asking player's own best if it's further down. */
  @Get('leaderboard')
  leaderboard(@CurrentUser() user: SessionUser): Promise<SprintLeaderboardResponse> {
    return this.games.sprintLeaderboard(user);
  }
}
