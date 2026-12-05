import {
  LEADERBOARD_SCOPES,
  SOLO_MODES,
  type LeaderboardScope,
  type SoloLeaderboardQuery,
  type SoloMode,
  type SoloSeasonQuery,
  type Variant,
} from '@blubbio/shared';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Min } from 'class-validator';
import { VARIANTS } from '../../game-settings/dto/game-mode.param';

export class SoloModeParam {
  @ApiProperty({ enum: SOLO_MODES })
  @IsIn(SOLO_MODES)
  mode: SoloMode;
}

export class SeasonQuery implements SoloSeasonQuery {
  @ApiPropertyOptional({
    enum: VARIANTS,
    description: "One of the mode's variants; its first when left out",
  })
  @IsOptional()
  @IsIn(VARIANTS)
  variant?: Variant;

  @ApiPropertyOptional({ description: "A season id; the variant's current season when left out" })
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
