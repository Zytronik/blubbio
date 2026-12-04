import { GAME_MODES, type GameMode } from '@blubbio/shared';
import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';

export class GameModeParam {
  @ApiProperty({ enum: GAME_MODES })
  @IsIn(GAME_MODES)
  mode: GameMode;
}
