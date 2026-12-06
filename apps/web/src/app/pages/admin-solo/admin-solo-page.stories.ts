import type { Meta, StoryObj } from '@storybook/angular-vite';
import { RUNNING_GAMES } from '../../../stories/sample-data';
import { ApiError, PENDING, storyApp } from '../../../stories/story-app';
import { AdminSoloPage } from './admin-solo-page';

const meta: Meta<AdminSoloPage> = {
  title: 'Pages/Admin solo/Page',
  component: AdminSoloPage,
  parameters: { layout: 'fullscreen' },
  args: { mode: 'sprint' },
  render: (args) => ({
    props: args,
    template: `<app-admin-solo-page [mode]="mode" />`,
  }),
};
export default meta;

type Story = StoryObj<AdminSoloPage>;

export const Running: Story = {
  decorators: [storyApp({ session: 'admin', api: { 'GET admin/games': RUNNING_GAMES } })],
};
// With each run's variant
export const Highscore: Story = {
  args: { mode: 'highscore' },
  decorators: [storyApp({ session: 'admin', api: { 'GET admin/games': RUNNING_GAMES } })],
};
export const Survival: Story = {
  args: { mode: 'survival' },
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
