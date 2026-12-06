import type { Meta, StoryObj } from '@storybook/angular-vite';
import { LEADERBOARD } from '../../../stories/sample-data';
import { storyApp } from '../../../stories/story-app';
import { SprintPage } from './sprint-page';

const meta: Meta<SprintPage> = {
  title: 'Pages/Sprint/Page',
  component: SprintPage,
  parameters: { layout: 'fullscreen' },
};
export default meta;

type Story = StoryObj<SprintPage>;

export const Registered: Story = {
  decorators: [storyApp({ api: { 'GET solo/sprint/leaderboard': LEADERBOARD } })],
};
export const Guest: Story = {
  decorators: [storyApp({ session: 'guest', api: { 'GET solo/sprint/leaderboard': LEADERBOARD } })],
};
