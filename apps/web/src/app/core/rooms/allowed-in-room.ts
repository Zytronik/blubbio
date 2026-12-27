import { type Signal, computed, inject } from '@angular/core';
import type { Room, SessionUser } from '@blubbio/shared';
import { AuthStore } from '../auth/auth.store';
import { RoomsStore } from './rooms.store';

export function allowedInRoom(rule: (room: Room, user: SessionUser) => boolean): Signal<boolean> {
  const auth = inject(AuthStore);
  const rooms = inject(RoomsStore);
  return computed(() => {
    const room = rooms.room();
    const user = auth.user();
    return room !== null && user !== null && rule(room, user);
  });
}
