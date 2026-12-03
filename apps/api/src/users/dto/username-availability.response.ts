import type { UsernameAvailability } from '@blubbio/shared';

export class UsernameAvailabilityResponse implements UsernameAvailability {
  username: string;

  available: boolean;
}
