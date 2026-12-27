import { Controller, Get, Query } from '@nestjs/common';
import { ApiBadRequestResponse, ApiTags } from '@nestjs/swagger';
import type { SessionUser } from '@blubbio/shared';
import { SignedIn, UsersOnly } from '../auth/access.decorators';
import { CurrentUser } from '../auth/current-user.decorator';
import { RankedLeaderboardQueryParams } from './dto/ranked-leaderboard.query';
import {
  RankedGameResponse,
  RankedLeaderboardEntryResponse,
  OwnRankedStandingResponse,
} from './dto/ranked.response';
import { RankedService } from './ranked.service';

@ApiTags('ranked')
@Controller('ranked')
export class RankedController {
  constructor(private readonly ranked: RankedService) {}

  @Get('me')
  @UsersOnly()
  me(@CurrentUser() user: SessionUser): Promise<OwnRankedStandingResponse> {
    return this.ranked.ownStanding(user.id);
  }

  @Get('games')
  @UsersOnly()
  games(@CurrentUser() user: SessionUser): Promise<RankedGameResponse[]> {
    return this.ranked.games(user.id);
  }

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
