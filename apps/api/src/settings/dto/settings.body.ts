import type { Controls, PlayerSettings } from '@blubbio/shared';
import {
  IsAudioSettings,
  IsControls,
  IsHandlingSettings,
  IsNotificationSettings,
  IsPreviewSettings,
} from '../../common/validators';
import {
  ApiControls,
  AudioSettingsResponse,
  HandlingSettingsResponse,
  NotificationSettingsResponse,
  PreviewSettingsResponse,
} from './settings.response';

export class SettingsBody implements PlayerSettings {
  @IsHandlingSettings()
  handling: HandlingSettingsResponse;

  @ApiControls()
  @IsControls()
  controls: Controls;

  @IsAudioSettings()
  audio: AudioSettingsResponse;

  @IsPreviewSettings()
  preview: PreviewSettingsResponse;

  @IsNotificationSettings()
  notifications: NotificationSettingsResponse;
}
