import type { Meta, StoryObj } from '@storybook/angular-vite';
import { ADMIN_USERS } from '../../../stories/sample-data';
import { ApiError, PENDING, storyApp } from '../../../stories/story-app';
import { AdminUsersPage } from './admin-users-page';

const meta: Meta<AdminUsersPage> = {
  title: 'Pages/Admin users/Page',
  component: AdminUsersPage,
  parameters: { layout: 'fullscreen' },
};
export default meta;

type Story = StoryObj<AdminUsersPage>;

// You (no actions on yourself), a player and a banned one.
export const Users: Story = {
  decorators: [storyApp({ session: 'admin', api: { 'GET admin/users': ADMIN_USERS } })],
};
export const ManyPages: Story = {
  decorators: [
    storyApp({ session: 'admin', api: { 'GET admin/users': { ...ADMIN_USERS, total: 120 } } }),
  ],
};
export const NoneFound: Story = {
  decorators: [storyApp({ session: 'admin', api: { 'GET admin/users': { users: [], total: 0 } } })],
};
export const Loading: Story = {
  decorators: [storyApp({ session: 'admin', api: { 'GET admin/users': PENDING } })],
};
export const Failed: Story = {
  decorators: [
    storyApp({
      session: 'admin',
      api: { 'GET admin/users': new ApiError(500, 'Something went wrong.') },
    }),
  ],
};
