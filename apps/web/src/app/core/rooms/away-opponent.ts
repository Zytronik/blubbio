import { computed, inject, type Signal } from '@angular/core';
import { seatedPlayers, type Room } from '@blubbio/shared';
import { AuthStore } from '../auth/auth.store';
import { ClockService } from './clock.service';

export interface AwayPlayer {
  username: string;
  // performance.now() when they leave and lose the match
  leavesAt: number;
}

// A seated player of the room's match who dropped out, while they still may come back
export function awayOpponent(room: Signal<Room | null>): Signal<AwayPlayer | null> {
  const auth = inject(AuthStore);
  const clock = inject(ClockService);
  return computed(() => {
    const current = room();
    if (current?.status !== 'playing') return null;
    for (const player of seatedPlayers(current)) {
      if (player.id === auth.user()?.id || player.reconnectBy === null) continue;
      return { username: player.username, leavesAt: clock.localTime(player.reconnectBy) };
    }
    return null;
  });
}
