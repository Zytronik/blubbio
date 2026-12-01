import {
  ACCOUNT_FIELD_ERRORS,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  type PasswordResetRequest,
} from '@blubbio/shared';
import { IsString, Length, MaxLength } from 'class-validator';

export class PasswordResetBody implements PasswordResetRequest {
  /** From the reset link */
  @IsString()
  @MaxLength(200)
  token: string;

  @IsString()
  @Length(PASSWORD_MIN_LENGTH, PASSWORD_MAX_LENGTH, { message: ACCOUNT_FIELD_ERRORS.password })
  password: string;
}
