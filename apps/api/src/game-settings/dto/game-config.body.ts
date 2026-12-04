import type { GameConfig } from '@blubbio/shared';
import { IsGameConfig, IsGameSettings } from '../../common/validators';
import { GameSettingsResponse, ModeOverridesResponse } from './game-settings.response';

export class GameConfigBody implements GameConfig {
  @IsGameSettings()
  general: GameSettingsResponse;

  // Checks the whole config: each mode's overrides on top of `general`.
  @IsGameConfig()
  modes: ModeOverridesResponse;
}
