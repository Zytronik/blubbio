import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { type FriendRelation, type FriendsOverview, relationTo } from '@blubbio/shared';
import { errorMessage } from '../api/error-message';
import { AuthStore } from '../auth/auth.store';
import { ToastStore } from '../toasts/toast.store';
import { ChannelApiService } from './channel-api.service';

// The player's friends and requests, for every screen that shows them; users only. The channel
// reloads it while it's open, for what friends are doing.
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
      // Quietly: the channel reloads it every few seconds.
      async load(): Promise<void> {
        if (!auth.hasAccount()) return;
        try {
          patchState(store, { overview: await api.friends() });
        } catch {
          // The last overview stays until the next load works.
        }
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
