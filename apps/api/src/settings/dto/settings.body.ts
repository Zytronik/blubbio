import { ApiProperty } from '@nestjs/swagger';
import { DEFAULT_SETTINGS, type Controls, type PlayerSettings } from '@blubbio/shared';
import { IsAudioSettings, IsControls, IsHandlingSettings } from '../../common/validators';
import { AudioSettingsResponse, HandlingSettingsResponse } from './settings.response';

export class SettingsBody implements PlayerSettings {
  @IsHandlingSettings()
  handling: HandlingSettingsResponse;

  /** Up to 3 `KeyboardEvent.code`s per action; a key does one thing only. */
  @ApiProperty({
    type: 'object',
    additionalProperties: { type: 'array', items: { type: 'string' }, maxItems: 3 },
    example: DEFAULT_SETTINGS.controls,
  })
  @IsControls()
  controls: Controls;

  @IsAudioSettings()
  audio: AudioSettingsResponse;
}
