import { ACCOUNT_FIELD_ERRORS, EMAIL_MAX_LENGTH, type RegisterRequest } from '@blubbio/shared';
import { IsOptional, MaxLength } from 'class-validator';
import { IsEmailOrEmpty, IsPassword, IsUsername } from '../../common/validators';

export class RegisterBody implements RegisterRequest {
  @IsUsername()
  username: string;

  @IsPassword()
  password: string;

  @IsOptional()
  @IsEmailOrEmpty()
  @MaxLength(EMAIL_MAX_LENGTH, { message: ACCOUNT_FIELD_ERRORS.email })
  email: string | null;
}
