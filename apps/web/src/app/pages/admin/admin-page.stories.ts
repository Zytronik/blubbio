import type { Meta, StoryObj } from '@storybook/angular-vite';
import { ADMIN_ROOMS, ADMIN_USERS, RUNNING_GAMES } from '../../../stories/sample-data';
import { PENDING, storyApp } from '../../../stories/story-app';
import { AdminPage } from './admin-page';

const meta: Meta<AdminPage> = {
  title: 'Pages/Admin/Page',
  component: AdminPage,
  parameters: { layout: 'fullscreen' },
};
export default meta;

type Story = StoryObj<AdminPage>;

export const Overview: Story = {
  decorators: [
    storyApp({
      session: 'admin',
      api: {
        'GET admin/games': RUNNING_GAMES,
        'GET admin/rooms': ADMIN_ROOMS,
        'GET admin/users': ADMIN_USERS,
      },
    }),
  ],
};
export const Loading: Story = {
  decorators: [
    storyApp({
      session: 'admin',
      api: { 'GET admin/games': PENDING, 'GET admin/rooms': PENDING, 'GET admin/users': PENDING },
    }),
  ],
};
