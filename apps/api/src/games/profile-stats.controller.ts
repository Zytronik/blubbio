import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiBadRequestResponse, ApiNotFoundResponse, ApiTags } from '@nestjs/swagger';
import { SignedIn } from '../auth/access.decorators';
import { ProfileModeParams } from './dto/profile-stats.query';
import { ProfileStatsResponse, SoloStatsResponse } from './dto/profile-stats.response';
import { SeasonQuery } from './dto/solo-leaderboard.query';
import { ProfileStatsService } from './profile-stats.service';

@ApiTags('profiles')
@SignedIn()
@Controller('profiles/:username/stats')
export class ProfileStatsController {
  constructor(private readonly stats: ProfileStatsService) {}

  @Get()
  @ApiNotFoundResponse({ description: 'No registered player with that name' })
  of(@Param('username') username: string): Promise<ProfileStatsResponse> {
    return this.stats.of(username);
  }

  @Get(':mode')
  @ApiBadRequestResponse({ description: 'Unknown mode, or a season that is no id' })
  @ApiNotFoundResponse({ description: 'No registered player with that name' })
  ofMode(
    @Param() { username, mode }: ProfileModeParams,
    @Query() { season }: SeasonQuery,
  ): Promise<SoloStatsResponse> {
    return this.stats.ofMode(username, mode, season);
  }
}
