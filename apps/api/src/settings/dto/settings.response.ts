import { ApiProperty } from '@nestjs/swagger';
import {
  DEFAULT_SETTINGS,
  KEYS_PER_ACTION,
  type AudioSettings,
  type NotificationSettings,
  type PreviewSettings,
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

export class PreviewSettingsResponse implements PreviewSettings {
  aimLine: number;

  landing: boolean;
}

export class NotificationSettingsResponse implements NotificationSettings {
  friendsOnline: boolean;
}

export class SettingsResponse implements PlayerSettings {
  handling: HandlingSettingsResponse;

  @ApiControls()
  controls: Controls;

  audio: AudioSettingsResponse;

  preview: PreviewSettingsResponse;

  notifications: NotificationSettingsResponse;
}
