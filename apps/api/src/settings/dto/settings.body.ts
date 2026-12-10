import type { Controls, PlayerSettings } from '@blubbio/shared';
import {
  IsAudioSettings,
  IsBubbleColors,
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

  @IsBubbleColors()
  bubbles: BubbleColorsResponse;
}
