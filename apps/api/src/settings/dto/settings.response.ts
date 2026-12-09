import { ApiProperty } from '@nestjs/swagger';
import {
  DEFAULT_SETTINGS,
  KEYS_PER_ACTION,
  type AudioSettings,
  type BubbleColors,
  type NotificationSettings,
  type Controls,
  type PlayerSettings,
} from '@blubbio/shared';
import type { HandlingSettings } from '@blubbio/game';

export function ApiControls(): PropertyDecorator {
  return ApiProperty({
    type: 'object',
    additionalProperties: { type: 'array', items: { type: 'string' }, maxItems: KEYS_PER_ACTION },
    example: DEFAULT_SETTINGS.controls,
  });
}

export class HandlingSettingsResponse implements HandlingSettings {
  aimSpeed: number;

  toggleAimSpeed: number;
}

export class AudioSettingsResponse implements AudioSettings {
  music: number;

  sfx: number;
}

export class NotificationSettingsResponse implements NotificationSettings {
  friendsOnline: boolean;
}

export class BubbleColorsResponse implements BubbleColors {
  @ApiProperty({ minimum: 0, maximum: 359, description: 'Hue of the first color, in degrees' })
  hue: number;

  @ApiProperty({ minimum: 0, maximum: 100 })
  colorfulness: number;
}

export class SettingsResponse implements PlayerSettings {
  handling: HandlingSettingsResponse;

  @ApiControls()
  controls: Controls;

  audio: AudioSettingsResponse;

  notifications: NotificationSettingsResponse;

  @ApiProperty({
    type: BubbleColorsResponse,
    nullable: true,
    description: 'Own bubble colors, or null for the classic ones',
  })
  bubbles: BubbleColorsResponse | null;
}
