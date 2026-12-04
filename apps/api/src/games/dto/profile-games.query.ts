import { GAME_MODES, type GameMode, type ProfileGamesQuery } from '@blubbio/shared';
import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsISO8601, IsOptional } from 'class-validator';

export class ProfileGamesQueryParams implements ProfileGamesQuery {
  @ApiProperty({ enum: GAME_MODES, required: false })
  @IsOptional()
  @IsIn(GAME_MODES)
  mode?: GameMode;

  @ApiProperty({
    required: false,
    description: 'Only games played before this time, for the next page',
  })
  @IsOptional()
  @IsISO8601()
  before?: string;
}
