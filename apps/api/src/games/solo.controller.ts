import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiBadRequestResponse, ApiTags } from '@nestjs/swagger';
import type { SessionUser, SoloMode } from '@blubbio/shared';
import { SignedIn, UsersOnly } from '../auth/access.decorators';
import { CurrentUser } from '../auth/current-user.decorator';
import { GameSettingsService } from '../game-settings/game-settings.service';
import { LeaderboardScopeQuery, SeasonQuery, SoloModeParam } from './dto/solo-leaderboard.query';
import { SoloLeaderboardResponse } from './dto/solo-leaderboard.response';
import { SeasonResponse } from './dto/season.response';
import { SoloBestsService } from './solo-bests.service';

// Each solo mode's leaderboards: one per season of each variant
@ApiTags('solo')
@Controller('solo/:mode')
export class SoloController {
  constructor(
    private readonly soloBests: SoloBestsService,
    private readonly gameSettings: GameSettingsService,
  ) {}

  @Get('seasons')
  @SignedIn()
  @ApiBadRequestResponse({ description: 'Unknown mode, or a variant of another mode' })
  seasons(
    @Param() { mode }: SoloModeParam,
    @Query() { variant }: SeasonQuery,
  ): Promise<SeasonResponse[]> {
    return this.gameSettings.seasons(mode, variant);
  }

  @Get('leaderboard')
  @SignedIn()
  @ApiBadRequestResponse({
    description: 'Unknown mode or scope, a variant of another mode, or a season that is no id',
  })
  leaderboard(
    @CurrentUser() user: SessionUser,
    @Param() { mode }: SoloModeParam,
    @Query() query: LeaderboardScopeQuery,
  ): Promise<SoloLeaderboardResponse> {
    return this.soloBests.leaderboard(user, mode, query.scope, this.season(mode, query));
  }

  @Get('mine')
  @UsersOnly()
  @ApiBadRequestResponse({
    description: 'Unknown mode, a variant of another mode, or a season that is no id',
  })
  mine(
    @CurrentUser() user: SessionUser,
    @Param() { mode }: SoloModeParam,
    @Query() query: SeasonQuery,
  ): Promise<SoloLeaderboardResponse> {
    return this.soloBests.own(user, mode, this.season(mode, query));
  }

  private season(mode: SoloMode, { variant, season }: SeasonQuery): number {
    return season ?? this.gameSettings.currentFor(mode, variant).id;
  }
}
