import { MAX_SEED, type RecordedInput } from '@blubbio/game';
import {
  MAX_SOLO_DURATION_MS,
  SOLO_MODES,
  type GameSubmission,
  type SoloMode,
} from '@blubbio/shared';
import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsInt, Max, Min } from 'class-validator';
import { IsHandlingSettings, IsRecordedInputs } from '../../common/validators';
import { HandlingSettingsResponse } from '../../settings/dto/settings.response';

export class GameSubmissionBody implements GameSubmission {
  @ApiProperty({ enum: SOLO_MODES })
  @IsIn(SOLO_MODES)
  mode: SoloMode;

  @IsInt()
  @Min(1)
  settingsId: number;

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
    description:
      "The player's inputs in order, and any edits an admin made to the running game (which keep it off the leaderboards)",
  })
  @IsRecordedInputs()
  inputs: RecordedInput[];

  @ApiProperty({
    description: 'When the game ended in the browser (ms); the server plays it to that time',
  })
  @IsInt()
  @Min(0)
  @Max(MAX_SOLO_DURATION_MS)
  duration: number;
}
