import { ApiProperty } from '@nestjs/swagger';
import { ROLES, type Role, type SessionUser } from '@blubbio/shared';

export class SessionUserResponse implements SessionUser {
  id: string;

  username: string;

  @ApiProperty({ enum: ROLES })
  role: Role;

  @ApiProperty({ type: String, nullable: true, example: 'CH' })
  country: string | null;
}
