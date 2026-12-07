import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { type FriendRelation, type FriendsOverview, relationTo } from '@blubbio/shared';
import { errorMessage } from '../api/error-message';
import { AuthStore } from '../auth/auth.store';
import { ToastStore } from '../toasts/toast.store';
import { ChannelApiService } from './channel-api.service';

export const FriendsStore = signalStore(
  { providedIn: 'root' },
  withState<{ overview: FriendsOverview | null; busy: string | null }>({
    overview: null,
    busy: null,
  }),
  withComputed(({ overview }) => ({
    incomingCount: computed(() => overview()?.incoming.length ?? 0),
  })),
  withMethods((store) => {
    const api = inject(ChannelApiService);
    const auth = inject(AuthStore);
    const toasts = inject(ToastStore);

    const change = async (
      username: string,
      call: () => Promise<FriendsOverview>,
      done: string,
    ): Promise<void> => {
      patchState(store, { busy: username });
      try {
        patchState(store, { overview: await call() });
        toasts.success(done);
      } catch (error: unknown) {
        toasts.error(errorMessage(error));
      } finally {
        patchState(store, { busy: null });
      }
    };

    const relation = (username: string): FriendRelation | null => {
      const overview = store.overview();
      return overview ? relationTo(overview, username) : null;
    };

    return {
      relation,
      async load(): Promise<void> {
        if (!auth.hasAccount()) return;
        try {
          patchState(store, { overview: await api.friends() });
        } catch {}
      },
      add(username: string): Promise<void> {
        const accepting = relation(username) === 'requestedYou';
        return change(
          username,
          () => api.addFriend(username),
          accepting
            ? `You and ${username} are friends now.`
            : `Friend request sent to ${username}.`,
        );
      },
      remove(username: string, done: string): Promise<void> {
        return change(username, () => api.removeFriend(username), done);
      },
    };
  }),
);
