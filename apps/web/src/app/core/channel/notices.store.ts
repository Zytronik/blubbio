import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { type NoticesOverview, unreadNotices } from '@blubbio/shared';
import { AuthStore } from '../auth/auth.store';
import { ChannelApiService } from './channel-api.service';

export const NoticesStore = signalStore(
  { providedIn: 'root' },
  withState<{ overview: NoticesOverview | null; failed: boolean }>({
    overview: null,
    failed: false,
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
      async load(): Promise<void> {
        if (!auth.hasAccount()) {
          patchState(store, { overview: null });
          return;
        }
        try {
          patchState(store, { overview: await api.notices(), failed: false });
        } catch {
          patchState(store, { failed: true });
        }
      },
      async read(): Promise<void> {
        const readAt = store.overview()?.notices[0]?.at;
        if (readAt === undefined) return;
        try {
          await api.readNotices();
          patchState(store, ({ overview }) => ({ overview: overview && { ...overview, readAt } }));
        } catch {}
      },
    };
  }),
);
