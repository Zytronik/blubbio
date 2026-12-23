import { inject } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, waitFor } from 'storybook/test';
import { FRIENDS, NO_FRIENDS, NOTICES, SESSIONS } from '../../../stories/sample-data';
import { ApiError, PENDING, serverSends, storyApp } from '../../../stories/story-app';
import { AuthStore } from '../../core/auth/auth.store';
import { NoticeAlerts } from '../../core/channel/notice-alerts';
import { UserBadge } from '../../features/user-badge/user-badge';
import { NotificationsPage } from './notifications-page';

const meta: Meta<NotificationsPage> = {
  title: 'Pages/Notifications/Page',
  component: NotificationsPage,
  parameters: { layout: 'fullscreen' },
};
export default meta;

type Story = StoryObj<NotificationsPage>;

const API = { 'GET friends': FRIENDS, 'GET notifications': NOTICES, 'POST notifications/read': {} };

export const SomeNew: Story = {
  decorators: [storyApp({ api: API })],
  render: () => ({
    moduleMetadata: { imports: [UserBadge] },
    template: '<app-user-badge /><app-notifications-page />',
  }),
  play: async ({ canvas }) => {
    await expect(await canvas.findAllByText('New')).toHaveLength(1);
    await expect(await canvas.findByRole('link', { name: 'Notifications' })).toBeInTheDocument();
    await expect(canvas.getAllByText('New')).toHaveLength(1);
    await expect(await canvas.findAllByRole('button', { name: 'Accept request' })).toHaveLength(1);
    const [request] = canvas.getAllByText('sent you a friend request');
    await expect(request).toHaveStyle({ textTransform: 'none', fontWeight: '400' });
  },
};
export const NoneYet: Story = {
  decorators: [storyApp({ api: { ...API, 'GET notifications': { ...NOTICES, notices: [] } } })],
};
export const Guest: Story = { decorators: [storyApp({ session: 'guest' })] };
export const Loading: Story = {
  decorators: [storyApp({ api: { ...API, 'GET notifications': PENDING } })],
};
export const Failed: Story = {
  decorators: [
    storyApp({ api: { ...API, 'GET notifications': new ApiError(500, 'Something went wrong.') } }),
  ],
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
    const message = 'Ranked season 2 starts on Friday at 18:00.';
    await canvas.findByText('Season 2 is coming');
    await canvas.findByText(message);
    sessionNow = {
      accessToken: 'story',
      user: { ...SESSIONS.user.user, id: 'user-2', username: 'Popcorn' },
    };
    noticesNow = PENDING;
    await auth?.login({ username: '', password: '' });
    await canvas.findByRole('status', { name: 'Loading your notifications' });
    await expect(canvas.queryByText(message)).toBeNull();
  },
};

function hidePage(hidden: boolean): void {
  Object.defineProperty(document, 'hidden', { configurable: true, value: hidden });
  document.dispatchEvent(new Event('visibilitychange'));
}

export const OpenInABackgroundTab: Story = {
  decorators: [storyApp({ api: { ...API, 'GET notifications': () => ({ ...NOTICES }) } })],
  render: SomeNew.render,
  beforeEach: () => {
    hidePage(true);
    return (): void => {
      Reflect.deleteProperty(document, 'hidden');
    };
  },
  play: async ({ canvas }) => {
    await canvas.findAllByText('sent you a friend request');
    await expect(
      await canvas.findByRole('link', { name: 'Notifications (1)' }),
    ).toBeInTheDocument();
    hidePage(false);
    await waitFor(() =>
      expect(canvas.getByRole('link', { name: 'Notifications' })).toBeInTheDocument(),
    );
  },
};
