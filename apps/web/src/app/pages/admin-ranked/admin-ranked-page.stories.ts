import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, within } from 'storybook/test';
import { ADMIN_ROOMS } from '../../../stories/sample-rooms';
import { ApiError, PENDING, storyApp } from '../../../stories/story-app';
import { AdminRankedPage } from './admin-ranked-page';

const meta: Meta<AdminRankedPage> = {
  title: 'Pages/Admin ranked/Page',
  component: AdminRankedPage,
  parameters: { layout: 'fullscreen' },
};
export default meta;

type Story = StoryObj<AdminRankedPage>;

export const Running: Story = {
  decorators: [storyApp({ session: 'admin', api: { 'GET admin/rooms': ADMIN_ROOMS } })],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByText('2 – 1')).toBeVisible();
    await expect(canvas.getAllByRole('link', { name: /^Watch/ })).toHaveLength(1);
  },
};
export const Nobody: Story = {
  decorators: [storyApp({ session: 'admin', api: { 'GET admin/rooms': [] } })],
};
export const Loading: Story = {
  decorators: [storyApp({ session: 'admin', api: { 'GET admin/rooms': PENDING } })],
};
export const Failed: Story = {
  decorators: [
    storyApp({
      session: 'admin',
      api: { 'GET admin/rooms': new ApiError(500, 'The server had a problem.') },
    }),
  ],
};
