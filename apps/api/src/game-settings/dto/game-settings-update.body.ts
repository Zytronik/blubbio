import type { GameSettingsUpdate } from '@blubbio/shared';
import { IsObject } from 'class-validator';
import { GameSettingsResponse } from './game-settings.response';

export class GameSettingsUpdateBody implements GameSettingsUpdate {
  @IsObject()
  settings: GameSettingsResponse;
}
