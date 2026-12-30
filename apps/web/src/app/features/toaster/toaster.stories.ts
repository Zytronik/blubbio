import { inject } from '@angular/core';
import { Router } from '@angular/router';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, fn, spyOn, userEvent, waitFor, within } from 'storybook/test';
import { PICK_MS } from '../../../../theme/durations';
import { FRIENDS, MATCH_FOUND, MATCH_SNAPSHOT, NO_FRIENDS } from '../../../stories/sample-data';
import { ROOM } from '../../../stories/sample-rooms';
import { serverSends, storyApp } from '../../../stories/story-app';
import { FriendsStore } from '../../core/channel/friends.store';
import { NoticeAlerts } from '../../core/channel/notice-alerts';
import { ActiveGameService } from '../../core/game/active-game.service';
import { RankedStore } from '../../core/ranked/ranked.store';
import { MatchService } from '../../core/rooms/match.service';
import { RoomsStore } from '../../core/rooms/rooms.store';
import { SEEN_CHANNEL, alertLine } from '../../core/toasts/away-alert';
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

const UPDATE = 'Server update';

export const WithToasts: Story = {
  decorators: [
    storyApp({
      session: null,
      init: (): void => {
        const toasts = inject(ToastStore);
        toasts.success({ icon: 'check', title: 'Logged out', text: 'See you next time!' });
        toasts.error({
          title: "Your settings couldn't be saved",
          text: "Can't reach the server. Are you online?",
        });
      },
    }),
  ],
};

let toasts: InstanceType<typeof ToastStore> | null = null;

function toastNamed(title: string): Element | null {
  return within(document.body).queryByText(title)?.closest('app-toast') ?? null;
}

function add(title: string): void {
  toasts?.success({ icon: 'check', title, text: 'See you next time!' });
}

const topOf = (title: string): number => toastNamed(title)!.getBoundingClientRect().top;

async function glidesFromWhereItWas(title: string, change: () => void): Promise<void> {
  const toast = toastNamed(title)!;
  await waitFor(() => expect(toast.getAnimations()).toHaveLength(0));
  const before = topOf(title);
  change();
  await waitFor(() => expect(toast.getAnimations()).toHaveLength(1));
  const [gliding] = toast.getAnimations();
  gliding!.currentTime = 0;
  await expect(Math.abs(topOf(title) - before)).toBeLessThan(2);
  gliding!.finish();
  await expect(Math.abs(topOf(title) - before)).toBeGreaterThan(toast.clientHeight / 2);
}

const withToasts = storyApp({
  session: null,
  init: (): void => {
    toasts = inject(ToastStore);
  },
});

export const ComeAndGo: Story = {
  decorators: [withToasts],
  play: async ({ canvas }) => {
    add('First');
    await canvas.findByText('First');
    await glidesFromWhereItWas('First', () => add('Second'));
    await glidesFromWhereItWas('First', () =>
      canvas.getAllByRole('button', { name: 'Dismiss' })[1]?.click(),
    );
    await waitFor(() => expect(toastNamed('Second')).toBeNull());
    canvas.getByRole('button', { name: 'Dismiss' }).click();
    await wait(PICK_MS / 5);
    await expect(toastNamed('First')).toBeInTheDocument();
    await waitFor(() => expect(toastNamed('First')).toBeNull());
  },
};
export const ComeAndGoAfterAResize: Story = {
  decorators: [withToasts],
  play: async ({ canvas }) => {
    add('First');
    add('Second');
    await canvas.findByText('Second');
    toastNamed('Second')!.setAttribute('style', 'padding-bottom: 60px');
    dispatchEvent(new Event('resize'));
    await glidesFromWhereItWas('First', () => add('Third'));
  },
};

function routerMissingAPage(): Router {
  const router = inject(Router);
  router.resetConfig([
    {
      path: 'gone',
      loadComponent: async (): Promise<never> => {
        throw new Error('No such file');
      },
    },
    ...router.config,
  ]);
  return router;
}

export const FirstPageNotLoaded: Story = {
  decorators: [
    storyApp({
      init: async (): Promise<void> => {
        await routerMissingAPage().navigateByUrl('/gone');
      },
    }),
  ],
  play: async ({ canvas }) => {
    await canvas.findByText("The page couldn't load");
    await waitFor(() => expect(location.pathname).toBe('/'));
  },
};

export const PageNotLoaded: Story = {
  beforeEach: () => {
    spyOn(window, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'));
  },
  decorators: [
    storyApp({
      init: async (): Promise<void> => {
        const router = routerMissingAPage();
        await router.navigateByUrl('/wiki');
        await router.navigateByUrl('/gone').catch(() => undefined);
      },
    }),
  ],
  play: async ({ canvas }) => {
    await canvas.findByText("The page couldn't load");
    await expect(location.pathname).toBe('/wiki');
  },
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
    const accepted = 'Cid accepted your friend request';
    const requested = 'Ann and Ben want to be your friends';
    serverSends('friend:accepted', 'Cid');
    game?.start('sprint');
    for (const username of ['Ann', 'Ben', 'Ann']) serverSends('friend:requested', username);
    await canvas.findByText(accepted);
    await expect(shown()).toEqual([accepted]);
    game?.stop();
    await canvas.findByText(requested);
    await expect(canvas.getByText('Answer in your notifications.')).toBeInTheDocument();
    serverSends('friend:requested', 'Ann');
    await expect(shown()).toEqual([accepted, requested]);
  },
};

async function expectBottomRight(toast: HTMLElement): Promise<void> {
  await waitFor(() => {
    const { right, bottom } = toast.getBoundingClientRect();
    return expect([innerWidth - right, innerHeight - bottom].map(Math.round)).toEqual([16, 16]);
  });
}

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
    const later = 'Season 2 starts on Friday.';
    const now = 'Restart in 5 minutes.';
    game?.start('sprint');
    serverSends('admin:message', { title: 'New season', text: later, priority: 'normal' });
    serverSends('admin:message', { title: UPDATE, text: now, priority: 'high' });
    await canvas.findByText(now);
    await expectBottomRight(canvas.getByRole('status'));
    await expect(canvas.queryByText(later)).toBeNull();
    await expect(document.title).toBe(`${UPDATE} · Restart in 5 minutes.`);
    game?.stop();
    await canvas.findByText(later);
    await waitFor(() => expect(notified()).toEqual([[UPDATE, now]]));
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
    await canvas.findByText("You're the host now");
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

function notified(): (string | undefined)[][] {
  return FakeNotification.shown.map(({ title, options }) => [title, options.body]);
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
    const detail = 'Your match is about to start.';
    const before = document.title;
    serverSends('ranked:found', MATCH_FOUND);
    await canvas.findByText(text);
    await expect(document.title).toBe(`${text} · ${detail}`);
    await waitFor(() => expect(notified()).toEqual([[text, detail]]));
    comeBack();
    await expect(document.title).toBe(before);
    await expect(FakeNotification.shown[0]?.close).toHaveBeenCalled();
    serverSends('ranked:found', MATCH_FOUND);
    await expect(document.title).toBe(before);
    await expect(notified()).toEqual([[text, detail]]);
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
    const detail = 'Get ready to play.';
    const { start } = MATCH_SNAPSHOT;
    serverSends('room:update', { ...ROOM, status: 'waiting' });
    serverSends('match:start', { ...start, playerIds: ['guest-2', 'guest-3'] });
    await expect(shown()).toEqual([]);
    serverSends('match:start', start);
    await canvas.findByText(text);
    await expect(document.title).toBe(`${text} · ${detail}`);
    await waitFor(() => expect(notified()).toEqual([[text, detail]]));
    serverSends('room:update', { ...ROOM, status: 'playing' });
    serverSends('match:start', start);
    await expect(shown()).toEqual([text]);
  },
};

const RESTART = { title: UPDATE, text: 'Restart in 5 minutes.', priority: 'high' } as const;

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
    await waitFor(() =>
      expect(notified()).toEqual([
        [UPDATE, RESTART.text],
        ['Ranked match found!', 'Your match is about to start.'],
      ]),
    );
    const [first, second] = FakeNotification.shown;
    await expect(first?.options.tag).not.toBe(second?.options.tag);
  },
};

export const TwoMessagesWhileAway: Story = {
  decorators: [listening],
  beforeEach: goAway,
  play: async () => {
    serverSends('admin:message', RESTART);
    const first = document.title;
    serverSends('admin:message', { ...RESTART, text: 'Restart in 1 minute.' });
    await expect(document.title).not.toBe(first);
    await expect(document.title).toContain('Restart in 1 minute.');
    await waitFor(() => expect(notified()).toHaveLength(2));
  },
};

export const SeenInAnotherTab: Story = {
  decorators: [listening],
  beforeEach: goAway,
  play: async () => {
    const before = document.title;
    const otherTab = new BroadcastChannel(SEEN_CHANNEL);
    serverSends('admin:message', RESTART);
    await expect(document.title).toBe(`${UPDATE} · Restart in 5 minutes.`);
    otherTab.postMessage(alertLine(RESTART));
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
      api: { 'GET friends': FRIENDS, 'DELETE friends/popcorn': NO_FRIENDS },
      init: (): void => {
        inject(NoticeAlerts);
        friends = inject(FriendsStore);
      },
    }),
  ],
  play: async ({ canvas }) => {
    const asks = 'popcorn wants to be your friend';
    serverSends('friend:requested', 'popcorn');
    await canvas.findByText(asks);
    await userEvent.click(canvas.getByRole('button', { name: 'Dismiss' }));
    await friends?.load();
    await friends?.remove('popcorn');
    await canvas.findByText('popcorn can ask you again.');
    serverSends('friend:requested', 'popcorn');
    await expect(await canvas.findByText(asks)).toBeInTheDocument();
  },
};
export const Empty: Story = { decorators: [storyApp({ session: null })] };
