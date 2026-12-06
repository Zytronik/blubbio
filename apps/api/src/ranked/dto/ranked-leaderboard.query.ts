import {
  LEADERBOARD_SCOPES,
  type LeaderboardScope,
  type RankedLeaderboardQuery,
} from '@blubbio/shared';
import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';

export class RankedLeaderboardQueryParams implements RankedLeaderboardQuery {
  @ApiProperty({ enum: LEADERBOARD_SCOPES, required: false, default: 'global' })
  @IsOptional()
  @IsIn(LEADERBOARD_SCOPES)
  scope: LeaderboardScope = 'global';
}
