import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, userEvent, within } from 'storybook/test';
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

async function clickFor(canvasElement: HTMLElement, username: string, name: string): Promise<void> {
  const row = (await within(canvasElement).findByText(username)).closest('li');
  if (!row) throw new Error(`No row for ${username}.`);
  await userEvent.click(within(row).getByRole('button', { name }));
}

export const ConfirmingADelete: Story = {
  decorators: [storyApp({ session: 'admin', api: { 'GET admin/users': ADMIN_USERS } })],
  play: async ({ canvasElement }) => {
    await clickFor(canvasElement, 'simitomorrow', 'Delete');
    const dialog = await within(document.body).findByRole('dialog', { name: 'Delete account?' });
    await expect(dialog).toBeInTheDocument();
  },
};
export const ConfirmingABan: Story = {
  decorators: [storyApp({ session: 'admin', api: { 'GET admin/users': ADMIN_USERS } })],
  play: async ({ canvasElement }) => {
    await clickFor(canvasElement, 'simitomorrow', 'Ban');
    const dialog = await within(document.body).findByRole('dialog', { name: 'Ban player?' });
    await expect(dialog).toBeInTheDocument();
  },
};
export const ResetLink: Story = {
  decorators: [
    storyApp({
      session: 'admin',
      api: {
        'GET admin/users': ADMIN_USERS,
        'POST admin/users/user-2/reset-link': {
          token: 'reset-token.secret',
          expiresAt: '2026-12-08T20:00:00.000Z',
        },
      },
    }),
  ],
  play: async ({ canvasElement }) => {
    await clickFor(canvasElement, 'simitomorrow', 'Reset link');
    const dialog = await within(document.body).findByRole('dialog', { name: 'Reset link' });
    await expect(dialog).toBeInTheDocument();
  },
};
export const Deleting: Story = {
  decorators: [
    storyApp({
      session: 'admin',
      api: { 'GET admin/users': ADMIN_USERS, 'DELETE admin/users/user-2': PENDING },
    }),
  ],
  play: async ({ canvasElement }) => {
    await clickFor(canvasElement, 'simitomorrow', 'Delete');
    const dialog = within(await within(document.body).findByRole('dialog'));
    const confirm = dialog.getByRole('button', { name: /^Delete/ });
    await userEvent.click(confirm);
    await expect(confirm).toHaveAttribute('aria-busy', 'true');
  },
};
