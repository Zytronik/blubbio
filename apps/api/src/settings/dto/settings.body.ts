import type { Controls, PlayerSettings } from '@blubbio/shared';
import {
  IsAudioSettings,
  IsControls,
  IsHandlingSettings,
  IsNotificationSettings,
} from '../../common/validators';
import {
  ApiControls,
  AudioSettingsResponse,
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
}
