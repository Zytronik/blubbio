import { inject } from '@angular/core';
import { Router } from '@angular/router';
import type { NoticesOverview } from '@blubbio/shared';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import {
  GALAXY_PAGE,
  ON_A_PHONE,
  ON_A_PHONE_SIDEWAYS,
  ON_A_TABLET,
  ON_A_TABLET_SIDEWAYS,
  inTheGalaxy,
  smallestGap,
} from '../../../stories/galaxy';
import { goesBackTo, openedFrom } from '../../../stories/opened-from';
import {
  ALL_ASKED,
  FRIENDS,
  MANY_NOTICES,
  NO_FRIENDS,
  NO_NOTICES,
  NOTICES,
  SESSIONS,
} from '../../../stories/sample-data';
import { ApiError, PENDING, serverSends, storyApp } from '../../../stories/story-app';
import { AuthStore } from '../../core/auth/auth.store';
import { NoticeAlerts } from '../../core/channel/notice-alerts';
import { NoticesStore } from '../../core/channel/notices.store';
import { WayBack } from '../../core/navigation/way-back';
import { NotificationsPage } from './notifications-page';

const meta: Meta<NotificationsPage> = {
  title: 'Pages/Notifications/Page',
  component: NotificationsPage,
  parameters: GALAXY_PAGE,
  decorators: inTheGalaxy,
};
export default meta;

type Story = StoryObj<NotificationsPage>;

const API = { 'GET friends': FRIENDS, 'GET notifications': NOTICES, 'POST notifications/read': {} };

async function nothingOverlaps(canvasElement: HTMLElement): Promise<void> {
  const rows = [...canvasElement.querySelectorAll('ul[aria-label="Notifications"] > li')];
  const title = canvasElement.querySelector('app-passing-title')!;
  await waitFor(() => expect(title.getAnimations({ subtree: true })).toHaveLength(0));
  await expect(title.getBoundingClientRect().top + scrollY).toBeLessThan(innerHeight / 2);
  for (const row of rows) await waitFor(() => expect(row.getAnimations()).toHaveLength(0));
  await expect(smallestGap(rows)).toBeGreaterThan(6);
  for (const row of rows) await expect(row.scrollWidth).toBeLessThanOrEqual(row.clientWidth);
  await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(innerWidth);
  const badge = canvasElement.querySelector('[aria-label="Your profile"]')!.parentElement!;
  await waitFor(() =>
    expect(
      Math.abs(badge.getBoundingClientRect().right - rows[0]!.getBoundingClientRect().right),
    ).toBeLessThan(1),
  );
}

export const SomeNew: Story = {
  decorators: [storyApp({ api: API })],
  play: async ({ canvas, canvasElement }) => {
    await expect(await canvas.findAllByText('New')).toHaveLength(1);
    await waitFor(() => expect(canvas.queryByRole('link', { name: 'Notifications' })).toBeNull());
    await expect(canvas.getAllByText('New')).toHaveLength(1);
    await expect(await canvas.findAllByRole('button', { name: 'Accept request' })).toHaveLength(1);
    await nothingOverlaps(canvasElement);
  },
};

const ofMany = (count: number): NoticesOverview => ({
  ...MANY_NOTICES,
  notices: MANY_NOTICES.notices.slice(0, count),
});
const withMany = storyApp({
  api: { ...API, 'GET friends': ALL_ASKED, 'GET notifications': MANY_NOTICES },
});

export const Many: Story = {
  decorators: [withMany],
  play: async ({ canvas, canvasElement }) => {
    const list = await canvas.findByRole('list', { name: 'Notifications' });
    await expect(list.children).toHaveLength(6);
    const more = await canvas.findByRole('button', { name: 'Show more' });
    await nothingOverlaps(canvasElement);
    more.focus();
    await userEvent.keyboard('{Enter}');
    await expect(list.children).toHaveLength(12);
    await waitFor(() => expect(list.children[6]).toHaveFocus());
    await userEvent.click(more);
    await expect(list.children).toHaveLength(MANY_NOTICES.notices.length);
    await expect(canvas.queryByRole('button', { name: 'Show more' })).toBeNull();
    await waitFor(() => expect(list.children[12]).toHaveFocus());
    await nothingOverlaps(canvasElement);
  },
};
export const StillShowsMoreOnTheWayBack: Story = {
  decorators: [
    storyApp({
      api: { ...API, 'GET friends': ALL_ASKED, 'GET notifications': MANY_NOTICES },
      init: () => inject(NoticesStore).showMore(),
    }),
  ],
  play: async ({ canvas }) => {
    const list = await canvas.findByRole('list', { name: 'Notifications' });
    await expect(list.children).toHaveLength(12);
  },
};
export const ExactlyOneScreen: Story = {
  decorators: [storyApp({ api: { ...API, 'GET notifications': ofMany(6) } })],
  play: async ({ canvas }) => {
    const list = await canvas.findByRole('list', { name: 'Notifications' });
    await expect(list.children).toHaveLength(6);
    await expect(canvas.queryByRole('button', { name: 'Show more' })).toBeNull();
  },
};
export const NoneYet: Story = {
  decorators: [storyApp({ api: { ...API, 'GET notifications': NO_NOTICES } })],
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('heading', { name: 'Nothing yet' })).toBeInTheDocument();
  },
};
export const Guest: Story = { decorators: [storyApp({ session: 'guest' })] };
export const Loading: Story = {
  decorators: [storyApp({ api: { ...API, 'GET notifications': PENDING } })],
};
export const Failed: Story = {
  decorators: [
    storyApp({ api: { ...API, 'GET notifications': new ApiError(500, 'Something went wrong.') } }),
  ],
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('alert')).toHaveTextContent("didn't load");
    await expect(canvas.getByRole('button', { name: 'try again' })).toBeInTheDocument();
  },
};
let answerNow: unknown;

export const TriesAgain: Story = {
  decorators: [storyApp({ api: { ...API, 'GET notifications': () => answerNow } })],
  beforeEach: () => {
    answerNow = new ApiError(503, 'Back soon.');
  },
  play: async ({ canvas }) => {
    const again = await canvas.findByRole('button', { name: 'try again' });
    answerNow = PENDING;
    await userEvent.click(again);
    await expect(again).toHaveAttribute('aria-busy', 'true');
    await expect(canvas.getByRole('alert')).toBeInTheDocument();
  },
};

export const OpenedOnSprint: Story = {
  decorators: [storyApp({ api: API }), openedFrom('notifications', '/solo/sprint')],
  play: goesBackTo('/solo/sprint'),
};
export const OpenedInARoom: Story = {
  decorators: [storyApp({ api: API }), openedFrom('notifications', '/rooms/ROOM42')],
  play: goesBackTo('/multi/rooms'),
};
export const ComingBackFromAProfile: Story = {
  decorators: [
    storyApp({
      api: API,
      init: (): void => {
        inject(WayBack).from(inject(Router).parseUrl('/notifications'), 'profile');
      },
    }),
    openedFrom('notifications', '/solo/sprint', '/u/popcorn'),
  ],
  play: goesBackTo('/solo/sprint'),
};

let friendsNow: unknown = NO_FRIENDS;

export const AskedWhileDisconnected: Story = {
  decorators: [
    storyApp({
      api: { ...API, 'GET friends': () => friendsNow },
      init: (): void => {
        inject(NoticeAlerts);
      },
    }),
  ],
  beforeEach: () => {
    friendsNow = NO_FRIENDS;
  },
  play: async ({ canvas }) => {
    await canvas.findAllByText('sent you a friend request');
    await expect(canvas.queryByRole('button', { name: 'Accept request' })).toBeNull();
    friendsNow = FRIENDS;
    serverSends('connect');
    await expect(await canvas.findByRole('button', { name: 'Accept request' })).toBeInTheDocument();
  },
};

let sessionNow: unknown = SESSIONS.user;
let noticesNow: unknown = NOTICES;
let auth: InstanceType<typeof AuthStore> | null = null;

export const SomeoneElseSignsIn: Story = {
  decorators: [
    storyApp({
      api: {
        ...API,
        'POST auth/login': () => sessionNow,
        'GET notifications': () => noticesNow,
      },
      init: (): void => {
        auth = inject(AuthStore);
      },
    }),
  ],
  beforeEach: () => {
    sessionNow = SESSIONS.user;
    noticesNow = NOTICES;
  },
  play: async ({ canvas }) => {
    await canvas.findByText('accepted your friend request');
    sessionNow = {
      accessToken: 'story',
      user: { ...SESSIONS.user.user, id: 'user-2', username: 'Popcorn' },
    };
    noticesNow = PENDING;
    await auth?.login({ username: '', password: '' });
    await canvas.findByRole('status', { name: 'Loading your notifications' });
    await expect(canvas.queryByText('accepted your friend request')).toBeNull();
  },
};

function hidePage(hidden: boolean): void {
  Object.defineProperty(document, 'hidden', { configurable: true, value: hidden });
  document.dispatchEvent(new Event('visibilitychange'));
}

const markRead = fn(() => ({}));

export const OpenInABackgroundTab: Story = {
  decorators: [
    storyApp({
      api: {
        ...API,
        'GET notifications': () => ({ ...NOTICES }),
        'POST notifications/read': markRead,
      },
    }),
  ],
  beforeEach: () => {
    markRead.mockClear();
    hidePage(true);
    return (): void => {
      Reflect.deleteProperty(document, 'hidden');
    };
  },
  play: async ({ canvas }) => {
    await canvas.findAllByText('sent you a friend request');
    await expect(markRead).not.toHaveBeenCalled();
    hidePage(false);
    await waitFor(() => expect(markRead).toHaveBeenCalled());
  },
};

export const ThePlanetScrollsAwayOnAPhone: Story = {
  decorators: [withMany],
  globals: ON_A_PHONE,
  play: async ({ canvas, canvasElement }) => {
    await canvas.findByRole('list', { name: 'Notifications' });
    const station = canvasElement.querySelector('app-signal-station')!;
    await expect(station.getBoundingClientRect().bottom).toBeGreaterThan(0);
    scrollTo(0, 400);
    await waitFor(() => expect(station.getBoundingClientRect().bottom).toBeLessThan(0));
    scrollTo(0, 0);
  },
};
export const OnAPhone: Story = { ...SomeNew, globals: ON_A_PHONE };
export const ManyOnAPhone: Story = { ...Many, globals: ON_A_PHONE };
export const ManyOnAPhoneSideways: Story = { ...Many, globals: ON_A_PHONE_SIDEWAYS };
export const ManyOnATablet: Story = { ...Many, globals: ON_A_TABLET };
export const ManyOnATabletSideways: Story = { ...Many, globals: ON_A_TABLET_SIDEWAYS };
export const NoneYetOnAPhone: Story = { ...NoneYet, globals: ON_A_PHONE };
export const LoadingOnAPhone: Story = { ...Loading, globals: ON_A_PHONE };
export const FailedOnAPhone: Story = { ...Failed, globals: ON_A_PHONE };
