import type { PublicProfile } from '@blubbio/shared';

export class ProfileResponse implements PublicProfile {
  username: string;

  /** Profile picture, `null` for none */
  avatarUrl: string | null;

  /** Wide image above the profile, `null` for none */
  bannerUrl: string | null;

  /** When the account was registered, ISO 8601 */
  joinedAt: string;
}
