import { ApiProperty } from '@nestjs/swagger';
import {
  DEFAULT_SETTINGS,
  type AudioSettings,
  type Controls,
  type HandlingSettings,
  type PlayerSettings,
} from '@blubbio/shared';

export class HandlingSettingsResponse implements HandlingSettings {
  /** Degrees per second, 10–240 */
  aimSpeed: number;

  /** Degrees per second while holding precise aim, 1–60 */
  preciseAimSpeed: number;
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
