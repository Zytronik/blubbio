import { computed, effect, inject, untracked } from '@angular/core';
import {
  patchState,
  signalStore,
  withComputed,
  withHooks,
  withLinkedState,
  withMethods,
} from '@ngrx/signals';
import { type NoticesOverview, unreadNotices } from '@blubbio/shared';
import { AuthStore } from '../auth/auth.store';
import { ChannelApiService } from './channel-api.service';

export const NOTICES_AT_A_TIME = 6;

export const NoticesStore = signalStore(
  { providedIn: 'root' },
  withLinkedState(() => {
    const { playerId } = inject(AuthStore);
    return {
      overview: (): NoticesOverview | null => {
        playerId();
        return null;
      },
      failed: (): boolean => {
        playerId();
        return false;
      },
      count: (): number => {
        playerId();
        return NOTICES_AT_A_TIME;
      },
    };
  }),
  withComputed(({ overview }) => ({
    unread: computed(() => {
      const now = overview();
      return now ? unreadNotices(now) : 0;
    }),
  })),
  withMethods((store) => {
    const api = inject(ChannelApiService);
    const auth = inject(AuthStore);

    return {
      showMore(): void {
        patchState(store, ({ count }) => ({ count: count + NOTICES_AT_A_TIME }));
      },
      async load(): Promise<void> {
        if (!auth.hasAccount()) return;
        const playerId = auth.playerId();
        const overview = await api.notices().catch(() => null);
        if (auth.playerId() !== playerId) return;
        patchState(store, overview ? { overview, failed: false } : { failed: true });
      },
      async read(): Promise<void> {
        const readAt = store.overview()?.notices[0]?.at;
        if (readAt === undefined) return;
        const playerId = auth.playerId();
        try {
          await api.readNotices();
          if (auth.playerId() !== playerId) return;
          patchState(store, ({ overview }) => ({ overview: overview && { ...overview, readAt } }));
        } catch {}
      },
    };
  }),
  withHooks({
    onInit(store, { playerId } = inject(AuthStore)): void {
      effect(() => {
        playerId();
        untracked(() => void store.load());
      });
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) void store.load();
      });
    },
  }),
);
