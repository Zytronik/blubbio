import type { Meta, StoryObj } from '@storybook/angular-vite';
import { LEADERBOARD, NO_SPRINTS } from '../../../../stories/sample-data';
import { ApiError, PENDING, storyApp } from '../../../../stories/story-app';
import { SprintLeaderboard } from './sprint-leaderboard';

const meta: Meta<SprintLeaderboard> = {
  title: 'Pages/Sprint/Sprint leaderboard',
  component: SprintLeaderboard,
};
export default meta;

type Story = StoryObj<SprintLeaderboard>;

export const Global: Story = {
  decorators: [
    storyApp({ api: { 'GET sprint/leaderboard': LEADERBOARD, 'GET sprint/mine': LEADERBOARD } }),
  ],
};
// Guests' own times come from this browser.
export const Guest: Story = {
  decorators: [storyApp({ session: 'guest', api: { 'GET sprint/leaderboard': LEADERBOARD } })],
};
export const NoTimes: Story = {
  decorators: [storyApp({ api: { 'GET sprint/leaderboard': NO_SPRINTS } })],
};
export const Loading: Story = {
  decorators: [storyApp({ api: { 'GET sprint/leaderboard': PENDING } })],
};
export const Failed: Story = {
  decorators: [
    storyApp({ api: { 'GET sprint/leaderboard': new ApiError(500, 'Something went wrong.') } }),
  ],
};
