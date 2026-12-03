import { ApiProperty } from '@nestjs/swagger';
import type { Role, SessionUser } from '@blubbio/shared';

export class SessionUserResponse implements SessionUser {
  id: string;

  username: string;

  @ApiProperty({ enum: ['user', 'guest'] })
  role: Role;

  @ApiProperty({ type: String, nullable: true, example: 'CH' })
  country: string | null;
}
