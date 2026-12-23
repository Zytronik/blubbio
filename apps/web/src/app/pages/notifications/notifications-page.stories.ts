import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect } from 'storybook/test';
import { FRIENDS, NOTICES } from '../../../stories/sample-data';
import { ApiError, PENDING, storyApp } from '../../../stories/story-app';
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
