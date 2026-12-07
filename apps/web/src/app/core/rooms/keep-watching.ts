import { DestroyRef, afterNextRender, inject } from '@angular/core';
import type { WatchServerEvents } from '@blubbio/shared';
import type { GameSocket } from './socket.service';

export type WatchListeners = { [E in keyof WatchServerEvents]?: WatchServerEvents[E] };

export function keepWatching(
  socket: GameSocket,
  join: () => void,
  listeners: WatchListeners,
): void {
  const entries = Object.entries(listeners) as [keyof WatchServerEvents, never][];
  for (const [event, listener] of entries) socket.on(event, listener);
  socket.on('connect', join);
  if (socket.connected) afterNextRender(join);
  inject(DestroyRef).onDestroy(() => {
    for (const [event, listener] of entries) socket.off(event, listener);
    socket.off('connect', join);
    socket.emit('watch:stop');
  });
}
