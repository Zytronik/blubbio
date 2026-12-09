import { ApiProperty } from '@nestjs/swagger';
import type { Controls, PlayerSettings } from '@blubbio/shared';
import {
  IsAudioSettings,
  IsBubbleColorsOrNull,
  IsControls,
  IsHandlingSettings,
  IsNotificationSettings,
} from '../../common/validators';
import {
  ApiControls,
  AudioSettingsResponse,
  BubbleColorsResponse,
  HandlingSettingsResponse,
  NotificationSettingsResponse,
} from './settings.response';

export class SettingsBody implements PlayerSettings {
  @IsHandlingSettings()
  handling: HandlingSettingsResponse;

  @ApiControls()
  @IsControls()
  controls: Controls;

  @IsAudioSettings()
  audio: AudioSettingsResponse;

  @IsNotificationSettings()
  notifications: NotificationSettingsResponse;

  @ApiProperty({
    type: BubbleColorsResponse,
    nullable: true,
    description: 'Own bubble colors, or null for the classic ones',
  })
  @IsBubbleColorsOrNull()
  bubbles: BubbleColorsResponse | null;
}
