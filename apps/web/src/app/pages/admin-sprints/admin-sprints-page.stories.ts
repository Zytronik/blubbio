import type { Meta, StoryObj } from '@storybook/angular-vite';
import { RUNNING_GAMES } from '../../../stories/sample-data';
import { ApiError, PENDING, storyApp } from '../../../stories/story-app';
import { AdminSprintsPage } from './admin-sprints-page';

const meta: Meta<AdminSprintsPage> = {
  title: 'Pages/Admin sprints',
  component: AdminSprintsPage,
  parameters: { layout: 'fullscreen' },
};
export default meta;

type Story = StoryObj<AdminSprintsPage>;

export const Running: Story = {
  decorators: [storyApp({ session: 'admin', api: { 'GET admin/games': RUNNING_GAMES } })],
};
export const Nobody: Story = {
  decorators: [storyApp({ session: 'admin', api: { 'GET admin/games': [] } })],
};
export const Loading: Story = {
  decorators: [storyApp({ session: 'admin', api: { 'GET admin/games': PENDING } })],
};
export const Failed: Story = {
  decorators: [
    storyApp({
      session: 'admin',
      api: { 'GET admin/games': new ApiError(500, 'Something went wrong.') },
    }),
  ],
};
