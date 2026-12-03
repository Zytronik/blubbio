import type { Controls, PlayerSettings } from '@blubbio/shared';
import { IsAudioSettings, IsControls, IsHandlingSettings } from '../../common/validators';
import { ApiControls, AudioSettingsResponse, HandlingSettingsResponse } from './settings.response';

export class SettingsBody implements PlayerSettings {
  @IsHandlingSettings()
  handling: HandlingSettingsResponse;

  @ApiControls()
  @IsControls()
  controls: Controls;

  @IsAudioSettings()
  audio: AudioSettingsResponse;
}
