import { ApiProperty } from '@nestjs/swagger';
import { GAME_MODES, type GameMode, type RunningGame } from '@blubbio/shared';

class RunningGamePlayerResponse implements RunningGame['player'] {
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
