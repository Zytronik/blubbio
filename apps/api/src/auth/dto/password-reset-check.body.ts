import type { PasswordResetCheckRequest } from '@blubbio/shared';
import { IsString, MaxLength } from 'class-validator';

export class PasswordResetCheckBody implements PasswordResetCheckRequest {
  @IsString()
  @MaxLength(200)
  token: string;
}
