import { ApiProperty } from '@nestjs/swagger';
import type { Role, SessionUser } from '@blubbio/shared';

export class SessionUserResponse implements SessionUser {
  /** A user's id, or `guest:<uuid>` for a guest */
  id: string;

  /** As shown in the game; guests are `Guest-<name>` */
  username: string;

  @ApiProperty({ enum: ['user', 'guest'] })
  role: Role;
}
