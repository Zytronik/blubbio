import type { Account } from '@blubbio/shared';

export class AccountResponse implements Account {
  id: string;

  username: string;

  email: string | null;

  createdAt: string;

  avatarUrl: string | null;

  bannerUrl: string | null;
}
