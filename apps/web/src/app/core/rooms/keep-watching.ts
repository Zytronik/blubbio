import { DestroyRef, afterNextRender, inject } from '@angular/core';
import type { GameSocket } from './socket.service';

// Joins the watched game now and on every reconnect, since a new connection isn't watching
// anything yet, and stops watching when the page closes. In an injection context.
export function keepWatching(socket: GameSocket, join: () => void): void {
  socket.on('connect', join);
  if (socket.connected) afterNextRender(join);
  inject(DestroyRef).onDestroy(() => {
    socket.off('connect', join);
    socket.emit('watch:stop');
  });
}
