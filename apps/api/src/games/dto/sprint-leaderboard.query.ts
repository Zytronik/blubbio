import {
  LEADERBOARD_SCOPES,
  type LeaderboardScope,
  type SprintLeaderboardQuery,
} from '@blubbio/shared';
import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';

export class LeaderboardScopeQuery implements SprintLeaderboardQuery {
  @ApiProperty({ enum: LEADERBOARD_SCOPES, required: false, default: 'global' })
  @IsOptional()
  @IsIn(LEADERBOARD_SCOPES)
  scope: LeaderboardScope = 'global';
}
