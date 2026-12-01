import type { UsernameAvailability } from '@blubbio/shared';

export class UsernameAvailabilityResponse implements UsernameAvailability {
  /** The username asked about, trimmed */
  username: string;

  /** `false` when taken (regardless of case) */
  available: boolean;
}
