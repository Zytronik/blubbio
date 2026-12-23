import { computed, inject } from '@angular/core';
import {
  patchState,
  signalStore,
  withComputed,
  withLinkedState,
  withMethods,
  withState,
} from '@ngrx/signals';
import { type FriendRelation, type FriendsOverview, relationTo } from '@blubbio/shared';
import { AuthStore } from '../auth/auth.store';
import { ToastStore } from '../toasts/toast.store';
import { ChannelApiService } from './channel-api.service';

export const FriendsStore = signalStore(
  { providedIn: 'root' },
  withState<{ busy: string | null }>({ busy: null }),
  withLinkedState(() => {
    const { playerId } = inject(AuthStore);
    return {
      overview: (): FriendsOverview | null => {
        playerId();
        return null;
      },
      unanswered: (): readonly string[] => {
        playerId();
        return [];
      },
    };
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
      await toasts.attempt(
        (on) => patchState(store, { busy: on ? username : null }),
        async () => {
          const playerId = auth.playerId();
          const overview = await call();
          if (auth.playerId() !== playerId) return;
          patchState(store, ({ unanswered }) => ({
            overview,
            unanswered: unanswered.filter((name) => name !== username),
          }));
          toasts.success(done);
        },
      );
    };

    const relation = (username: string): FriendRelation | null => {
      const overview = store.overview();
      return overview ? relationTo(overview, username) : null;
    };

    return {
      relation,
      async load(): Promise<void> {
        if (!auth.hasAccount()) return;
        const playerId = auth.playerId();
        try {
          const overview = await api.friends();
          if (auth.playerId() === playerId) patchState(store, { overview });
        } catch {}
      },
      isNewRequest(username: string): boolean {
        if (store.unanswered().includes(username)) return false;
        patchState(store, ({ unanswered }) => ({ unanswered: [...unanswered, username] }));
        return true;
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
