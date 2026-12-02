import { ApiProperty } from '@nestjs/swagger';
import {
  DEFAULT_SETTINGS,
  type AudioSettings,
  type Controls,
  type PlayerSettings,
} from '@blubbio/shared';
import { type HandlingSettings } from '@blubbio/game';

export class HandlingSettingsResponse implements HandlingSettings {
  /** Degrees per second, 1–240 */
  aimSpeed: number;

  /** Degrees per second while the aim toggle is held, 1–240 */
  toggleAimSpeed: number;
}

export class AudioSettingsResponse implements AudioSettings {
  /** 0–100 */
  music: number;

  /** Sound effects, 0–100 */
  sfx: number;
}

export class SettingsResponse implements PlayerSettings {
  handling: HandlingSettingsResponse;

  /** Up to 3 `KeyboardEvent.code`s per action; a key does one thing only. */
  @ApiProperty({
    type: 'object',
    additionalProperties: { type: 'array', items: { type: 'string' }, maxItems: 3 },
    example: DEFAULT_SETTINGS.controls,
  })
  controls: Controls;

  audio: AudioSettingsResponse;
}
