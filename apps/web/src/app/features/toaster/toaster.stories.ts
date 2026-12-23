import { inject } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, fn } from 'storybook/test';
import { MATCH_FOUND, MATCH_SNAPSHOT, ROOM } from '../../../stories/sample-data';
import { serverSends, storyApp } from '../../../stories/story-app';
import { NoticeAlerts } from '../../core/channel/notice-alerts';
import { ActiveGameService } from '../../core/game/active-game.service';
import { RankedStore } from '../../core/ranked/ranked.store';
import { MatchService } from '../../core/rooms/match.service';
import { RoomsStore } from '../../core/rooms/rooms.store';
import { ToastStore } from '../../core/toasts/toast.store';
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
let toasts: InstanceType<typeof ToastStore> | null = null;

function shown(): string[] | undefined {
  return toasts?.toasts().map(({ text }) => text);
}

export const FriendRequests: Story = {
  decorators: [
    storyApp({
      init: (): void => {
        inject(NoticeAlerts);
        game = inject(ActiveGameService);
        toasts = inject(ToastStore);
      },
    }),
  ],
  play: async ({ canvas }) => {
    const accepted = 'Cid accepted your friend request.';
    const requested = 'Ann and Ben want to be your friends. Answer in the Channel.';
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
        toasts = inject(ToastStore);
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
    await expect(notified()).toEqual([now]);
  },
};

export const NewHost: Story = {
  decorators: [
    storyApp({
      init: (): void => {
        inject(RoomsStore);
        toasts = inject(ToastStore);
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
    await expect(notified()).toEqual([text]);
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
        toasts = inject(ToastStore);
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
    await expect(notified()).toEqual([text]);
    serverSends('room:update', { ...ROOM, status: 'playing' });
    serverSends('match:start', start);
    await expect(shown()).toEqual([text]);
  },
};
export const Empty: Story = { decorators: [storyApp({ session: null })] };
