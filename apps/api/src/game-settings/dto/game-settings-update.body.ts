import type { GameSettingsUpdate } from '@blubbio/shared';
import { IsObject } from 'class-validator';
import { GameSettingsResponse } from './game-settings.response';

export class GameSettingsUpdateBody implements GameSettingsUpdate {
  // Checked by the service, for the mode it's saved for: what a mode needs depends on it.
  @IsObject()
  settings: GameSettingsResponse;
}
