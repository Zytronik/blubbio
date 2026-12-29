import {
  PROFILE_GAMES_MODES,
  type ProfileGamesMode,
  type ProfileGamesQuery,
} from '@blubbio/shared';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsISO8601, IsOptional, Min } from 'class-validator';

export class ProfileGamesQueryParams implements ProfileGamesQuery {
  @ApiProperty({
    enum: PROFILE_GAMES_MODES,
    required: false,
    description: '`versus` has every match, `ranked` only the ranked ones',
  })
  @IsOptional()
  @IsIn(PROFILE_GAMES_MODES)
  mode?: ProfileGamesMode;

  @ApiProperty({
    required: false,
    description: 'A season of a solo mode: only its games. Only with that mode.',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  season?: number;

  @ApiProperty({
    required: false,
    description: 'Only games played before this time, for the next page',
  })
  @IsOptional()
  @IsISO8601()
  before?: string;
}
