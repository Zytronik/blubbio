import { inject } from '@angular/core';
import { Router } from '@angular/router';
import type { Room, RoomResult, RoomSettings, RoomSummary } from '@blubbio/shared';
import { patchState, signalStore, withHooks, withMethods, withState } from '@ngrx/signals';
import { SocketService } from '../core/socket.service';
import { ToastStore } from '../layout/toast.store';

const ANSWER_TIMEOUT_MS = 8000;

interface RoomsState {
  /** Public rooms, while the listing is open; `null` before the first answer */
  listing: RoomSummary[] | null;
  /** The room this player is in */
  room: Room | null;
}

/** Rooms through the socket: the listing, and the player's own room kept up to date by the API. */
export const RoomsStore = signalStore(
  { providedIn: 'root' },
  withState<RoomsState>({ listing: null, room: null }),
  withMethods((store, { socket } = inject(SocketService), toasts = inject(ToastStore)) => {
    let watching = false;

    /** Applies a room result; on failure the reason shows as a toast. */
    const settle = async (request: () => Promise<RoomResult>): Promise<boolean> => {
      try {
        const result = await request();
        if (!result.ok) {
          toasts.error(result.error);
          return false;
        }
        patchState(store, { room: result.room });
        return true;
      } catch {
        toasts.error("The server didn't answer. Are you online?");
        return false;
      }
    };
    const watch = async (): Promise<void> => {
      watching = true;
      try {
        patchState(store, {
          listing: await socket.timeout(ANSWER_TIMEOUT_MS).emitWithAck('rooms:watch'),
        });
      } catch {
        toasts.error("The room listing couldn't be loaded.");
      }
    };

    return {
      watch,
      unwatch(): void {
        watching = false;
        socket.emit('rooms:unwatch');
      },
      /** A new socket isn't watching yet: the listing asks again. */
      rewatch(): void {
        if (watching) void watch();
      },
      create: (settings: RoomSettings): Promise<boolean> =>
        settle(() => socket.timeout(ANSWER_TIMEOUT_MS).emitWithAck('room:create', settings)),
      join: (roomId: string): Promise<boolean> =>
        settle(() => socket.timeout(ANSWER_TIMEOUT_MS).emitWithAck('room:join', roomId)),
      leave(): void {
        socket.emit('room:leave');
        patchState(store, { room: null });
      },
      updateSettings: (settings: RoomSettings): Promise<boolean> =>
        settle(() => socket.timeout(ANSWER_TIMEOUT_MS).emitWithAck('room:settings', settings)),
      kick: (playerId: string): Promise<boolean> =>
        settle(() => socket.timeout(ANSWER_TIMEOUT_MS).emitWithAck('room:kick', playerId)),
      makeHost: (playerId: string): Promise<boolean> =>
        settle(() => socket.timeout(ANSWER_TIMEOUT_MS).emitWithAck('room:host', playerId)),
      start: (): Promise<boolean> =>
        settle(() => socket.timeout(ANSWER_TIMEOUT_MS).emitWithAck('room:start')),
      end: (): Promise<boolean> =>
        settle(() => socket.timeout(ANSWER_TIMEOUT_MS).emitWithAck('room:end')),
    };
  }),
  withHooks({
    onInit(store): void {
      const { socket } = inject(SocketService);
      const toasts = inject(ToastStore);
      const router = inject(Router);
      socket.on('connect', () => store.rewatch());
      socket.on('rooms:list', (listing) => patchState(store, { listing }));
      socket.on('room:update', (room) => patchState(store, { room }));
      socket.on('room:kicked', (name) => {
        toasts.error(`You were kicked from ${name}.`);
        void router.navigateByUrl('/multi/rooms');
      });
    },
  }),
);
