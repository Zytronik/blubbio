import { computed, effect, inject, untracked } from '@angular/core';
import { Router } from '@angular/router';
import type {
  LobbyMode,
  Room,
  RoomGame,
  RoomResult,
  RoomSettings,
  RoomSummary,
} from '@blubbio/shared';
import { patchState, signalStore, withHooks, withMethods, withState } from '@ngrx/signals';
import { AuthStore } from '../auth/auth.store';
import { SettingsStore } from '../settings/settings.store';
import { ToastStore } from '../toasts/toast.store';
import { NO_ANSWER, SocketService } from './socket.service';

interface RoomsState {
  listing: RoomSummary[] | null;
  room: Room | null;
}

export const RoomsStore = signalStore(
  { providedIn: 'root' },
  withState<RoomsState>({ listing: null, room: null }),
  withMethods(
    (
      store,
      sockets = inject(SocketService),
      { socket } = sockets,
      toasts = inject(ToastStore),
      playerSettings = inject(SettingsStore),
    ) => {
      let watching = false;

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
          toasts.error(NO_ANSWER);
          return false;
        }
      };
      const watch = async (): Promise<void> => {
        watching = true;
        try {
          patchState(store, {
            listing: await sockets.ask('rooms:watch'),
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
        rewatch(): void {
          if (watching) void watch();
        },
        create: (settings: RoomSettings): Promise<boolean> =>
          settle(() =>
            sockets.ask('room:create', {
              settings,
              handling: playerSettings.settings().handling,
            }),
          ),
        join: (roomId: string): Promise<boolean> =>
          settle(() =>
            sockets.ask('room:join', {
              roomId,
              handling: playerSettings.settings().handling,
            }),
          ),
        leave(): void {
          socket.emit('room:leave');
          patchState(store, { room: null });
        },
        updateSettings: (settings: RoomSettings): Promise<boolean> =>
          settle(() => sockets.ask('room:settings', settings)),
        changeMode: (mode: LobbyMode): Promise<boolean> =>
          settle(() => sockets.ask('room:mode', mode)),
        updateGame: (game: RoomGame): Promise<boolean> =>
          settle(() => sockets.ask('room:game', game)),
        kick: (playerId: string): Promise<boolean> =>
          settle(() => sockets.ask('room:kick', playerId)),
        makeHost: (playerId: string): Promise<boolean> =>
          settle(() => sockets.ask('room:host', playerId)),
        start: (): Promise<boolean> => settle(() => sockets.ask('room:start')),
        end: (): Promise<boolean> => settle(() => sockets.ask('room:end')),
        ready: (ready: boolean): Promise<boolean> => settle(() => sockets.ask('room:ready', ready)),
        play: (playing: boolean): Promise<boolean> =>
          settle(() => sockets.ask('room:play', playing)),
      };
    },
  ),
  withHooks({
    onInit(store): void {
      const { socket } = inject(SocketService);
      const auth = inject(AuthStore);
      const toasts = inject(ToastStore);
      const router = inject(Router);
      const settings = inject(SettingsStore);
      const handling = computed(() => settings.settings().handling);
      effect(() => {
        const changed = handling();
        untracked(() => {
          if (store.room() !== null) socket.emit('room:handling', changed);
        });
      });
      socket.on('connect', () => store.rewatch());
      socket.on('rooms:list', (listing) => patchState(store, { listing }));
      socket.on('room:update', (room) => {
        const before = store.room();
        patchState(store, { room });
        if (!room || room.ranked || room.id !== before?.id || room.hostId === before.hostId) return;
        if (room.hostId === auth.user()?.id) toasts.success("You're the host now.");
      });
      socket.on('room:kicked', (name) => {
        toasts.error(`You were kicked from ${name}.`);
        void router.navigateByUrl('/multi/rooms');
      });
    },
  }),
);
