import {
  LEADERBOARD_SCOPES,
  SOLO_MODES,
  type LeaderboardScope,
  type SoloLeaderboardQuery,
  type SoloMode,
  type SoloSeasonQuery,
} from '@blubbio/shared';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Min } from 'class-validator';

export class SoloModeParam {
  @ApiProperty({ enum: SOLO_MODES })
  @IsIn(SOLO_MODES)
  mode: SoloMode;
}

export class SeasonQuery implements SoloSeasonQuery {
  @ApiPropertyOptional({ description: "A season id; the mode's current season when left out" })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  season?: number;
}

export class LeaderboardScopeQuery extends SeasonQuery implements SoloLeaderboardQuery {
  @ApiProperty({ enum: LEADERBOARD_SCOPES, required: false, default: 'global' })
  @IsOptional()
  @IsIn(LEADERBOARD_SCOPES)
  scope: LeaderboardScope = 'global';
}
