import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect } from 'storybook/test';
import {
  HIGHSCORE_LEADERBOARD,
  HIGHSCORE_SEASONS,
  LEADERBOARD,
  NO_SPRINTS,
  SURVIVAL_LEADERBOARD,
  SURVIVAL_SEASONS,
} from '../../../stories/sample-data';
import { ApiError, PENDING, storyApp } from '../../../stories/story-app';
import { Toaster } from '../toaster/toaster';
import { SoloLeaderboard } from './solo-leaderboard';

const meta: Meta<SoloLeaderboard> = {
  title: 'Features/Solo leaderboard',
  component: SoloLeaderboard,
  args: { mode: 'sprint', extras: [] },
  render: (args) => ({
    props: args,
    template: `<app-solo-leaderboard [mode]="mode" [extras]="extras" />`,
  }),
};
export default meta;

type Story = StoryObj<SoloLeaderboard>;

export const Global: Story = {
  decorators: [
    storyApp({
      api: { 'GET solo/sprint/leaderboard': LEADERBOARD, 'GET solo/sprint/mine': LEADERBOARD },
    }),
  ],
};
export const Highscore: Story = {
  args: { mode: 'highscore' },
  decorators: [
    storyApp({
      api: {
        'GET solo/highscore/seasons': HIGHSCORE_SEASONS,
        'GET solo/highscore/leaderboard': HIGHSCORE_LEADERBOARD,
      },
    }),
  ],
};
export const SurvivalHeadStart: Story = {
  args: { mode: 'survival', extras: ['headStart'] },
  decorators: [
    storyApp({
      api: {
        'GET solo/survival/seasons': SURVIVAL_SEASONS,
        'GET solo/survival/leaderboard': SURVIVAL_LEADERBOARD,
      },
    }),
  ],
};
export const Guest: Story = {
  decorators: [storyApp({ session: 'guest', api: { 'GET solo/sprint/leaderboard': LEADERBOARD } })],
};
export const NoTimes: Story = {
  decorators: [storyApp({ api: { 'GET solo/sprint/leaderboard': NO_SPRINTS } })],
};
export const NoScores: Story = {
  args: { mode: 'highscore' },
  decorators: [
    storyApp({
      api: {
        'GET solo/highscore/seasons': HIGHSCORE_SEASONS,
        'GET solo/highscore/leaderboard': NO_SPRINTS,
      },
    }),
  ],
};
export const Loading: Story = {
  decorators: [storyApp({ api: { 'GET solo/sprint/leaderboard': PENDING } })],
};
export const Failed: Story = {
  decorators: [
    storyApp({
      api: { 'GET solo/sprint/leaderboard': new ApiError(500, 'Something went wrong.') },
    }),
  ],
  render: () => ({
    moduleMetadata: { imports: [Toaster] },
    template: '<app-solo-leaderboard mode="sprint" /><app-toaster />',
  }),
  play: async ({ canvas }) => {
    const alert = await canvas.findByRole('alert');
    await expect(alert).toHaveTextContent("The leaderboard couldn't load");
    await expect(alert).toHaveTextContent('Something went wrong.');
    await expect(canvas.getAllByRole('alert')).toHaveLength(1);
  },
};
