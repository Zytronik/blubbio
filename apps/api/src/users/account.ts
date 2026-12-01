import type { Account } from '@blubbio/shared';
import type { UserEntity } from './user.entity';

export function toAccount(user: UserEntity): Account {
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    createdAt: user.createdAt.toISOString(),
  };
}
