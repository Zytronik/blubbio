import { ACCOUNT_FIELD_ERRORS, EMAIL_MAX_LENGTH, type RegisterRequest } from '@blubbio/shared';
import { IsOptional, MaxLength } from 'class-validator';
import { IsEmailOrEmpty, IsPassword, IsUsername } from '../../common/validators';

export class RegisterBody implements RegisterRequest {
  /** 2–15 letters, digits, `_` or `-`; unique regardless of case */
  @IsUsername()
  username: string;

  /** 8–72 characters */
  @IsPassword()
  password: string;

  /** Optional and unverified: only for support and password resets. Empty or `null` for none. */
  @IsOptional()
  @IsEmailOrEmpty()
  @MaxLength(EMAIL_MAX_LENGTH, { message: ACCOUNT_FIELD_ERRORS.email })
  email: string | null;
}
