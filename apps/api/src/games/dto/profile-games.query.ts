import { GAME_MODES, type GameMode, type ProfileGamesQuery } from '@blubbio/shared';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsISO8601, IsOptional, Min } from 'class-validator';

export class ProfileGamesQueryParams implements ProfileGamesQuery {
  @ApiProperty({ enum: GAME_MODES, required: false })
  @IsOptional()
  @IsIn(GAME_MODES)
  mode?: GameMode;

  @ApiProperty({
    required: false,
    description: "A season of a solo mode's variant: only its games. Only with that mode.",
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
