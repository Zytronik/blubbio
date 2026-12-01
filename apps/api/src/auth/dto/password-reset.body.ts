import type { PasswordResetRequest } from '@blubbio/shared';
import { IsPassword } from '../../common/validators';
import { PasswordResetCheckBody } from './password-reset-check.body';

export class PasswordResetBody extends PasswordResetCheckBody implements PasswordResetRequest {
  /** 8–72 characters */
  @IsPassword()
  password: string;
}
