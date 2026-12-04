import { ApiProperty } from '@nestjs/swagger';
import { SOLO_MODES, type PlayerIdentity, type RunningGame, type SoloMode } from '@blubbio/shared';

class PlayerIdentityResponse implements PlayerIdentity {
  id: string;
  username: string;
  isGuest: boolean;
}

export class RunningGameResponse implements RunningGame {
  player: PlayerIdentityResponse;

  @ApiProperty({ enum: SOLO_MODES })
  mode: SoloMode;

  startedAt: string;
}
