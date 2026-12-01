import {
  ACCOUNT_FIELD_ERRORS,
  EMAIL_MAX_LENGTH,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  type RegisterRequest,
} from '@blubbio/shared';
import { IsOptional, IsString, Length, MaxLength } from 'class-validator';
import { IsEmailOrEmpty, IsUsername } from '../../common/validators';

export class RegisterBody implements RegisterRequest {
  /** 2–15 letters, digits, `_` or `-`; unique regardless of case */
  @IsUsername()
  username: string;

  @IsString()
  @Length(PASSWORD_MIN_LENGTH, PASSWORD_MAX_LENGTH, { message: ACCOUNT_FIELD_ERRORS.password })
  password: string;

  /** Optional and unverified: only for support and password resets. Empty or `null` for none. */
  @IsOptional()
  @IsEmailOrEmpty()
  @MaxLength(EMAIL_MAX_LENGTH, { message: ACCOUNT_FIELD_ERRORS.email })
  email: string | null;
}
