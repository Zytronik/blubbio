import { computed, inject } from '@angular/core';
import {
  patchState,
  signalStore,
  withComputed,
  withLinkedState,
  withMethods,
  withState,
} from '@ngrx/signals';
import {
  type FriendRelation,
  type FriendsOverview,
  relationTo,
  usernameKey,
} from '@blubbio/shared';
import { AuthStore } from '../auth/auth.store';
import { ToastStore, type ToastText } from '../toasts/toast.store';
import { ChannelApiService } from './channel-api.service';

const REMOVED: Readonly<
  Record<
    Exclude<FriendRelation, 'none'>,
    { title: (name: string) => string; text: (name: string) => string; failed: string }
  >
> = {
  friends: {
    title: (name) => `${name} is no longer your friend`,
    text: () => 'You can ask them again.',
    failed: "The friend wasn't removed",
  },
  requested: {
    title: () => 'Request taken back',
    text: () => 'You can ask again.',
    failed: "The request wasn't taken back",
  },
  requestedYou: {
    title: () => 'Request turned down',
    text: (name) => `${name} can ask you again.`,
    failed: "The request wasn't turned down",
  },
};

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
      done: ToastText,
      failed: string,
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
          toasts.success({ ...done, icon: 'person' });
        },
        failed,
      );
    };

    const relation = (username: string): FriendRelation | null => {
      const overview = store.overview();
      return overview ? relationTo(overview, username) : null;
    };

    return {
      relation,
      canAsk: (username: string): boolean =>
        auth.hasAccount() && usernameKey(username) !== usernameKey(auth.user()?.username ?? ''),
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
            ? {
                title: `You and ${username} are friends now`,
                text: 'See what they play in the Channel.',
              }
            : { title: 'Friend request sent', text: `${username} can accept it now.` },
          accepting ? "The request wasn't accepted" : "The request wasn't sent",
        );
      },
      async remove(username: string): Promise<void> {
        const current = relation(username);
        if (current === null || current === 'none') return;
        const { title, text, failed } = REMOVED[current];
        await change(
          username,
          () => api.removeFriend(username),
          { title: title(username), text: text(username) },
          failed,
        );
      },
    };
  }),
);
