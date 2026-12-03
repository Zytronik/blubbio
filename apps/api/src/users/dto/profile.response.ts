import type { PublicProfile } from '@blubbio/shared';

export class ProfileResponse implements PublicProfile {
  username: string;

  avatarUrl: string | null;

  bannerUrl: string | null;

  joinedAt: string;
}
