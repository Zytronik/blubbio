import type { Account } from '@blubbio/shared';

export class AccountResponse implements Account {
  id: string;

  /** As the player typed it */
  username: string;

  /** Optional and unverified: only for support and password resets */
  email: string | null;

  /** ISO 8601 */
  createdAt: string;

  /** Profile picture, `null` for none */
  avatarUrl: string | null;

  /** Wide image on the profile, `null` for none */
  bannerUrl: string | null;
}
