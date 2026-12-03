import type { PasswordResetCheck } from '@blubbio/shared';

export class PasswordResetCheckResponse implements PasswordResetCheck {
  username: string;
}
