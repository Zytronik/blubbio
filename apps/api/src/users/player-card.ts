import type { PlayerCard } from '@blubbio/shared';
import type { UserEntity } from './user.entity';

export function toPlayerCard({ id, username, avatarUrl, country }: UserEntity): PlayerCard {
  return { id, username, avatarUrl, country };
}
