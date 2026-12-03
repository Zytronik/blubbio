import { Controller, Get, Query } from '@nestjs/common';
import { ApiBadRequestResponse, ApiTags } from '@nestjs/swagger';
import type { SessionUser } from '@blubbio/shared';
import { CurrentUser } from '../auth/current-user.decorator';
import { SignedIn } from '../auth/signed-in.decorator';
import { UsersOnly } from '../auth/users-only.decorator';
import { LeaderboardScopeQuery } from './dto/sprint-leaderboard.query';
import { SprintLeaderboardResponse } from './dto/sprint-leaderboard.response';
import { SprintBestsService } from './sprint-bests.service';

@ApiTags('sprint')
@Controller('sprint')
export class SprintController {
  constructor(private readonly sprintBests: SprintBestsService) {}

  @Get('leaderboard')
  @SignedIn()
  @ApiBadRequestResponse({ description: 'Unknown scope' })
  leaderboard(
    @CurrentUser() user: SessionUser,
    @Query() query: LeaderboardScopeQuery,
  ): Promise<SprintLeaderboardResponse> {
    return this.sprintBests.leaderboard(user, query.scope);
  }

  @Get('mine')
  @UsersOnly()
  mine(@CurrentUser() user: SessionUser): Promise<SprintLeaderboardResponse> {
    return this.sprintBests.own(user);
  }
}
