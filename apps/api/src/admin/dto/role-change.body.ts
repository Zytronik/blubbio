import { ACCOUNT_ROLES, type AccountRole, type RoleChange } from '@blubbio/shared';
import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';

export class RoleChangeBody implements RoleChange {
  @ApiProperty({ enum: ACCOUNT_ROLES })
  @IsIn(ACCOUNT_ROLES)
  role: AccountRole;
}
