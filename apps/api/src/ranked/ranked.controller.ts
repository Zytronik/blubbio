import { Controller, Get, Query } from '@nestjs/common';
import { ApiBadRequestResponse, ApiTags } from '@nestjs/swagger';
import type { SessionUser } from '@blubbio/shared';
import { SignedIn, UsersOnly } from '../auth/access.decorators';
import { CurrentUser } from '../auth/current-user.decorator';
import { RankedLeaderboardQueryParams } from './dto/ranked-leaderboard.query';
import {
  RankedGameResponse,
  RankedLeaderboardEntryResponse,
  RankedStandingResponse,
} from './dto/ranked.response';
import { RankedService } from './ranked.service';

@ApiTags('ranked')
@Controller('ranked')
export class RankedController {
  constructor(private readonly ranked: RankedService) {}

  // A new player's standing before their first ranked match
  @Get('me')
  @UsersOnly()
  me(@CurrentUser() user: SessionUser): Promise<RankedStandingResponse> {
    return this.ranked.standingOrNew(user.id);
  }

  @Get('games')
  @UsersOnly()
  games(@CurrentUser() user: SessionUser): Promise<RankedGameResponse[]> {
    return this.ranked.games(user.id);
  }

  // National: the asking player's country; empty when it isn't known
  @Get('leaderboard')
  @SignedIn()
  @ApiBadRequestResponse({ description: 'Unknown scope' })
  leaderboard(
    @CurrentUser() user: SessionUser,
    @Query() { scope }: RankedLeaderboardQueryParams,
  ): Promise<RankedLeaderboardEntryResponse[]> {
    return this.ranked.leaderboard(scope, user.country);
  }
}
