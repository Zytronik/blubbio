import {
  LEADERBOARD_SCOPES,
  type LeaderboardScope,
  type SprintLeaderboardQuery,
  type SprintSeasonQuery,
} from '@blubbio/shared';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Min } from 'class-validator';

export class SeasonQuery implements SprintSeasonQuery {
  @ApiPropertyOptional({ description: 'A season id; the current season when left out' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  season?: number;
}

export class LeaderboardScopeQuery extends SeasonQuery implements SprintLeaderboardQuery {
  @ApiProperty({ enum: LEADERBOARD_SCOPES, required: false, default: 'global' })
  @IsOptional()
  @IsIn(LEADERBOARD_SCOPES)
  scope: LeaderboardScope = 'global';
}
