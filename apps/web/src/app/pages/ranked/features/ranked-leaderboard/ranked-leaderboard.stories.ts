import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect } from 'storybook/test';
import { ApiError, PENDING, storyApp } from '../../../../../stories/story-app';
import { RANKED_LEADERBOARD } from '../../../../../stories/sample-data';
import { withToaster } from '../../../../../stories/toaster';
import { RankedLeaderboard } from './ranked-leaderboard';

const meta: Meta<RankedLeaderboard> = {
  title: 'Pages/Ranked/Features/Ranked leaderboard',
  component: RankedLeaderboard,
};
export default meta;

type Story = StoryObj<RankedLeaderboard>;

export const Players: Story = {
  decorators: [storyApp({ api: { 'GET ranked/leaderboard': RANKED_LEADERBOARD } })],
};
export const Empty: Story = {
  decorators: [storyApp({ api: { 'GET ranked/leaderboard': [] } })],
};
export const Loading: Story = {
  decorators: [storyApp({ api: { 'GET ranked/leaderboard': PENDING } })],
};
export const Failed: Story = {
  decorators: [
    storyApp({ api: { 'GET ranked/leaderboard': new ApiError(500, 'Something went wrong.') } }),
    ...withToaster,
  ],
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('alert')).toHaveTextContent(
      "The leaderboard couldn't load",
    );
  },
};
