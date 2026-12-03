import { ApiProperty } from '@nestjs/swagger';
import {
  SOLO_MODES,
  type SoloMode,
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

  @ApiProperty({ enum: SOLO_MODES })
  mode: SoloMode;

  startedAt: string;
}
