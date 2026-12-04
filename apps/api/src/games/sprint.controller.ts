import { Controller, Get, Query } from '@nestjs/common';
import { ApiBadRequestResponse, ApiTags } from '@nestjs/swagger';
import type { SessionUser } from '@blubbio/shared';
import { SignedIn, UsersOnly } from '../auth/access.decorators';
import { CurrentUser } from '../auth/current-user.decorator';
import { GameSettingsService } from '../game-settings/game-settings.service';
import { LeaderboardScopeQuery, SeasonQuery } from './dto/sprint-leaderboard.query';
import { SprintLeaderboardResponse } from './dto/sprint-leaderboard.response';
import { SprintSeasonResponse } from './dto/sprint-season.response';
import { SprintBestsService } from './sprint-bests.service';

@ApiTags('sprint')
@Controller('sprint')
export class SprintController {
  constructor(
    private readonly sprintBests: SprintBestsService,
    private readonly gameSettings: GameSettingsService,
  ) {}

  @Get('seasons')
  @SignedIn()
  seasons(): Promise<SprintSeasonResponse[]> {
    return this.gameSettings.seasons('sprint');
  }

  @Get('leaderboard')
  @SignedIn()
  @ApiBadRequestResponse({ description: 'Unknown scope, or a season that is no id' })
  leaderboard(
    @CurrentUser() user: SessionUser,
    @Query() query: LeaderboardScopeQuery,
  ): Promise<SprintLeaderboardResponse> {
    return this.sprintBests.leaderboard(user, query.scope, this.season(query));
  }

  @Get('mine')
  @UsersOnly()
  @ApiBadRequestResponse({ description: 'A season that is no id' })
  mine(
    @CurrentUser() user: SessionUser,
    @Query() query: SeasonQuery,
  ): Promise<SprintLeaderboardResponse> {
    return this.sprintBests.own(user, this.season(query));
  }

  private season({ season }: SeasonQuery): number {
    return season ?? this.gameSettings.currentFor('sprint').id;
  }
}
