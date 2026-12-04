import { ApiProperty } from '@nestjs/swagger';
import {
  GAME_MODES,
  type GameMode,
  type RunningGame,
  type RunningGamePlayer,
} from '@blubbio/shared';

class RunningGamePlayerResponse implements RunningGamePlayer {
  id: string;
  username: string;
  isGuest: boolean;
}

export class RunningGameResponse implements RunningGame {
  player: RunningGamePlayerResponse;

  @ApiProperty({ enum: GAME_MODES })
  mode: GameMode;

  startedAt: string;
}
