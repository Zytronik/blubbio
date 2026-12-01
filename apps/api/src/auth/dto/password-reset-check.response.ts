import type { PasswordResetCheck } from '@blubbio/shared';

export class PasswordResetCheckResponse implements PasswordResetCheck {
  /** Whose password the link resets */
  username: string;
}
