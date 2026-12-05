import { ApiProperty } from '@nestjs/swagger';
import {
  SOLO_MODES,
  type PlayerIdentity,
  type RunningGame,
  type SoloMode,
  type Variant,
} from '@blubbio/shared';
import { VARIANTS } from '../../game-settings/dto/game-mode.param';

class PlayerIdentityResponse implements PlayerIdentity {
  id: string;
  username: string;
  isGuest: boolean;
}

export class RunningGameResponse implements RunningGame {
  player: PlayerIdentityResponse;

  @ApiProperty({ enum: SOLO_MODES })
  mode: SoloMode;

  @ApiProperty({ enum: VARIANTS })
  variant: Variant;

  startedAt: string;
}
