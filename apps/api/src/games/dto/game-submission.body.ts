import { MAX_SEED, MOD_IDS, type ModId, type PlayerInput } from '@blubbio/game';
import {
  MAX_SOLO_DURATION_MS,
  SOLO_MODES,
  type GameSubmission,
  type SoloMode,
} from '@blubbio/shared';
import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsIn, IsInt, Max, Min } from 'class-validator';
import { IsPlayerInputs, IsHandlingSettings } from '../../common/validators';
import { HandlingSettingsResponse } from '../../settings/dto/settings.response';

export class GameSubmissionBody implements GameSubmission {
  @ApiProperty({ enum: SOLO_MODES })
  @IsIn(SOLO_MODES)
  mode: SoloMode;

  @IsInt()
  @Min(1)
  settingsId: number;

  // Which the settings offer, each once and none in conflict, is checked with the settings.
  @ApiProperty({ enum: MOD_IDS, isArray: true })
  @IsArray()
  @IsIn(MOD_IDS, { each: true })
  mods: ModId[];

  // Whether the settings offer it is checked with the settings.
  @ApiProperty({ description: 'Where on the levels the run started (ms); 0 from the start' })
  @IsInt()
  @Min(0)
  @Max(MAX_SOLO_DURATION_MS)
  headStart: number;

  @IsInt()
  rulesVersion: number;

  @IsInt()
  @Min(0)
  @Max(MAX_SEED)
  seed: number;

  @IsHandlingSettings()
  handling: HandlingSettingsResponse;

  @ApiProperty({
    type: 'array',
    items: { type: 'object' },
    example: [
      { t: 0, type: 'press', control: 'left' },
      { t: 120, type: 'release', control: 'left' },
      { t: 180, type: 'shoot' },
    ],
  })
  @IsPlayerInputs()
  inputs: PlayerInput[];

  @ApiProperty({
    description: 'When the game ended in the browser (ms); the server plays it to that time',
  })
  @IsInt()
  @Min(0)
  @Max(MAX_SOLO_DURATION_MS)
  duration: number;
}
