import { inject } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import {
  FRIENDS,
  MATCH_FOUND,
  MATCH_SNAPSHOT,
  NO_FRIENDS,
  ROOM,
} from '../../../stories/sample-data';
import { serverSends, storyApp } from '../../../stories/story-app';
import { FriendsStore } from '../../core/channel/friends.store';
import { NoticeAlerts } from '../../core/channel/notice-alerts';
import { ActiveGameService } from '../../core/game/active-game.service';
import { RankedStore } from '../../core/ranked/ranked.store';
import { MatchService } from '../../core/rooms/match.service';
import { RoomsStore } from '../../core/rooms/rooms.store';
import { SEEN_CHANNEL } from '../../core/toasts/away-alert';
import { ToastStore } from '../../core/toasts/toast.store';
import { wait } from '../../core/time/timers';
import { Toaster } from './toaster';

const meta: Meta<Toaster> = {
  title: 'Features/Toaster',
  component: Toaster,
  parameters: { layout: 'fullscreen' },
};
export default meta;

type Story = StoryObj<Toaster>;

export const WithToasts: Story = {
  decorators: [
    storyApp({
      session: null,
      init: (): void => {
        const toasts = inject(ToastStore);
        toasts.success('Logged out.');
        toasts.error("Your settings couldn't be saved. Can't reach the server. Are you online?");
      },
    }),
  ],
};

let game: ActiveGameService | null = null;
function shown(): (string | null | undefined)[] {
  return within(document.body)
    .queryAllByRole('status')
    .map((toast) => toast.querySelector('p')?.textContent);
}

export const FriendRequests: Story = {
  decorators: [
    storyApp({
      init: (): void => {
        inject(NoticeAlerts);
        game = inject(ActiveGameService);
      },
    }),
  ],
  play: async ({ canvas }) => {
    const accepted = 'Cid accepted your friend request.';
    const requested = 'Ann and Ben want to be your friends. Answer in your notifications.';
    serverSends('friend:accepted', 'Cid');
    game?.start('sprint');
    for (const username of ['Ann', 'Ben', 'Ann']) serverSends('friend:requested', username);
    await canvas.findByText(accepted);
    await expect(shown()).toEqual([accepted]);
    game?.stop();
    await canvas.findByText(requested);
    serverSends('friend:requested', 'Ann');
    await expect(shown()).toEqual([accepted, requested]);
  },
};

export const AdminMessages: Story = {
  decorators: [
    storyApp({
      init: (): void => {
        inject(NoticeAlerts);
        game = inject(ActiveGameService);
      },
    }),
  ],
  beforeEach: goAway,
  play: async ({ canvas }) => {
    const later = 'Message from the blubb.io team: Season 2 starts on Friday.';
    const now = 'Message from the blubb.io team: Restart in 5 minutes.';
    game?.start('sprint');
    serverSends('admin:message', { text: 'Season 2 starts on Friday.', priority: 'normal' });
    serverSends('admin:message', { text: 'Restart in 5 minutes.', priority: 'high' });
    const { top } = (await canvas.findByText(now)).getBoundingClientRect();
    await expect(top).toBeLessThan(window.innerHeight / 2);
    await expect(shown()).toEqual([now]);
    await expect(document.title).toBe(now);
    game?.stop();
    await canvas.findByText(later);
    await waitFor(() => expect(notified()).toEqual([now]));
  },
};

export const NewHost: Story = {
  decorators: [
    storyApp({
      init: (): void => {
        inject(RoomsStore);
      },
    }),
  ],
  play: async ({ canvas }) => {
    const theirs = { ...ROOM, hostId: 'guest-2' };
    serverSends('room:update', { ...theirs, ranked: true });
    serverSends('room:update', { ...ROOM, ranked: true });
    serverSends('room:update', theirs);
    await expect(shown()).toEqual([]);
    serverSends('room:update', ROOM);
    await canvas.findByText("You're the host now.");
  },
};
class FakeNotification extends EventTarget {
  static readonly permission = 'granted';
  static shown: FakeNotification[] = [];
  readonly close = fn();

  constructor(
    readonly title: string,
    readonly options: NotificationOptions,
  ) {
    super();
    FakeNotification.shown.push(this);
  }
}

const hasFocus = fn();

function goAway(): () => void {
  const { Notification } = window;
  const { title } = document;
  FakeNotification.shown = [];
  Object.assign(window, { Notification: FakeNotification });
  Object.assign(document, { hasFocus: hasFocus.mockReturnValue(false) });
  return (): void => {
    Object.assign(window, { Notification });
    Reflect.deleteProperty(document, 'hasFocus');
    document.title = title;
  };
}

function comeBack(): void {
  hasFocus.mockReturnValue(true);
  window.dispatchEvent(new Event('focus'));
}

function notified(): (string | undefined)[] {
  return FakeNotification.shown.map(({ options }) => options.body);
}

export const RankedMatchFound: Story = {
  decorators: [
    storyApp({
      init: (): void => {
        inject(RankedStore);
      },
    }),
  ],
  beforeEach: goAway,
  play: async ({ canvas }) => {
    const text = 'Ranked match found!';
    const before = document.title;
    serverSends('ranked:found', MATCH_FOUND);
    await canvas.findByText(text);
    await expect(document.title).toBe(text);
    await waitFor(() => expect(notified()).toEqual([text]));
    comeBack();
    await expect(document.title).toBe(before);
    await expect(FakeNotification.shown[0]?.close).toHaveBeenCalled();
    serverSends('ranked:found', MATCH_FOUND);
    await expect(document.title).toBe(before);
    await expect(notified()).toEqual([text]);
  },
};

export const GameStarting: Story = {
  decorators: [
    storyApp({
      init: (): void => {
        inject(MatchService);
      },
    }),
  ],
  beforeEach: goAway,
  play: async ({ canvas }) => {
    const text = 'Your game is starting!';
    const { start } = MATCH_SNAPSHOT;
    serverSends('room:update', { ...ROOM, status: 'waiting' });
    serverSends('match:start', { ...start, playerIds: ['guest-2', 'guest-3'] });
    await expect(shown()).toEqual([]);
    serverSends('match:start', start);
    await canvas.findByText(text);
    await expect(document.title).toBe(text);
    await waitFor(() => expect(notified()).toEqual([text]));
    serverSends('room:update', { ...ROOM, status: 'playing' });
    serverSends('match:start', start);
    await expect(shown()).toEqual([text]);
  },
};

const RESTART = { text: 'Restart in 5 minutes.', priority: 'high' } as const;
const RESTART_TEXT = 'Message from the blubb.io team: Restart in 5 minutes.';

const listening = storyApp({
  init: (): void => {
    inject(NoticeAlerts);
    inject(RankedStore);
  },
});

export const WaitsForTheReturn: Story = {
  decorators: [listening],
  beforeEach: goAway,
  play: async ({ canvas }) => {
    serverSends('ranked:found', MATCH_FOUND);
    await canvas.findByText('Ranked match found!');
    await wait(4500);
    await expect(shown()).toEqual(['Ranked match found!']);
    comeBack();
    await waitFor(() => expect(shown()).toEqual([]), { timeout: 6000 });
  },
};

export const TwoAlertsWhileAway: Story = {
  decorators: [listening],
  beforeEach: goAway,
  play: async () => {
    serverSends('admin:message', RESTART);
    serverSends('ranked:found', MATCH_FOUND);
    await waitFor(() => expect(notified()).toEqual([RESTART_TEXT, 'Ranked match found!']));
    const [first, second] = FakeNotification.shown;
    await expect(first?.options.tag).not.toBe(second?.options.tag);
  },
};

export const SeenInAnotherTab: Story = {
  decorators: [listening],
  beforeEach: goAway,
  play: async () => {
    const before = document.title;
    const otherTab = new BroadcastChannel(SEEN_CHANNEL);
    serverSends('admin:message', RESTART);
    await expect(document.title).toBe(RESTART_TEXT);
    otherTab.postMessage(RESTART_TEXT);
    await waitFor(() => expect(document.title).toBe(before));
    await wait(200);
    serverSends('admin:message', RESTART);
    await wait(500);
    await expect(document.title).toBe(before);
    await expect(notified()).toEqual([]);
    otherTab.close();
  },
};

let friends: InstanceType<typeof FriendsStore> | null = null;

export const AskedAgainAfterDeclining: Story = {
  decorators: [
    storyApp({
      api: { 'GET friends': FRIENDS, 'DELETE friends/Ann': NO_FRIENDS },
      init: (): void => {
        inject(NoticeAlerts);
        friends = inject(FriendsStore);
      },
    }),
  ],
  play: async ({ canvas }) => {
    const asks = 'Ann wants to be your friend. Answer in your notifications.';
    serverSends('friend:requested', 'Ann');
    await canvas.findByText(asks);
    await userEvent.click(canvas.getByRole('button', { name: 'Dismiss' }));
    await friends?.remove('Ann', 'Request from Ann turned down.');
    serverSends('friend:requested', 'Ann');
    await expect(await canvas.findByText(asks)).toBeInTheDocument();
  },
};
export const Empty: Story = { decorators: [storyApp({ session: null })] };
