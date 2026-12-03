import type { GameInput } from '@blubbio/game';
import { GAME_MODES, type GameMode, type GameSubmission } from '@blubbio/shared';
import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsInt, Max, Min } from 'class-validator';
import { IsGameInputs, IsHandlingSettings } from '../../common/validators';
import { HandlingSettingsResponse } from '../../settings/dto/settings.response';

export class GameSubmissionBody implements GameSubmission {
  @ApiProperty({ enum: GAME_MODES })
  @IsIn(GAME_MODES)
  mode: GameMode;

  /** `GAME_RULES_VERSION` the game was played under */
  @IsInt()
  rulesVersion: number;

  /** The game's seed, 0 to 2³² − 1 */
  @IsInt()
  @Min(0)
  @Max(2 ** 32 - 1)
  seed: number;

  @IsHandlingSettings()
  handling: HandlingSettingsResponse;

  /** Every input in order of time, as the engine took them: `{ t, type, control? , rows? }` */
  @ApiProperty({
    type: 'array',
    items: { type: 'object' },
    example: [
      { t: 0, type: 'press', control: 'left' },
      { t: 120, type: 'release', control: 'left' },
      { t: 180, type: 'shoot' },
    ],
  })
  @IsGameInputs()
  inputs: GameInput[];
}
