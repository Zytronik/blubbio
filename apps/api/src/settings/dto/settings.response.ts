import { ApiProperty } from '@nestjs/swagger';
import {
  DEFAULT_SETTINGS,
  type AudioSettings,
  type Controls,
  type PlayerSettings,
} from '@blubbio/shared';
import { type HandlingSettings } from '@blubbio/game';

export class HandlingSettingsResponse implements HandlingSettings {
  aimSpeed: number;

  toggleAimSpeed: number;
}

export class AudioSettingsResponse implements AudioSettings {
  music: number;

  sfx: number;
}

export class SettingsResponse implements PlayerSettings {
  handling: HandlingSettingsResponse;

  @ApiProperty({
    type: 'object',
    additionalProperties: { type: 'array', items: { type: 'string' }, maxItems: 3 },
    example: DEFAULT_SETTINGS.controls,
  })
  controls: Controls;

  audio: AudioSettingsResponse;
}
