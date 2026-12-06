import type { Meta, StoryObj } from '@storybook/angular-vite';
import {
  HIGHSCORE_LEADERBOARD,
  HIGHSCORE_SEASONS,
  LEADERBOARD,
  NO_SPRINTS,
  SURVIVAL_LEADERBOARD,
  SURVIVAL_SEASONS,
} from '../../../stories/sample-data';
import { ApiError, PENDING, storyApp } from '../../../stories/story-app';
import { SoloLeaderboard } from './solo-leaderboard';

const meta: Meta<SoloLeaderboard> = {
  title: 'Features/Solo leaderboard',
  component: SoloLeaderboard,
  args: { mode: 'sprint', variant: 'standard', extras: [] },
  render: (args) => ({
    props: args,
    template: `<app-solo-leaderboard [mode]="mode" [variant]="variant" [extras]="extras" />`,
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
// Points, best first, with each run's mods
export const HighscoreMods: Story = {
  args: { mode: 'highscore', variant: 'rising', extras: ['mods'] },
  decorators: [
    storyApp({
      api: {
        'GET solo/highscore/seasons': HIGHSCORE_SEASONS,
        'GET solo/highscore/leaderboard': HIGHSCORE_LEADERBOARD,
      },
    }),
  ],
};
// The time each run reached, with where it started
export const SurvivalHeadStart: Story = {
  args: { mode: 'survival', variant: 'headStart', extras: ['headStart'] },
  decorators: [
    storyApp({
      api: {
        'GET solo/survival/seasons': SURVIVAL_SEASONS,
        'GET solo/survival/leaderboard': SURVIVAL_LEADERBOARD,
      },
    }),
  ],
};
// Guests' own times come from this browser.
export const Guest: Story = {
  decorators: [storyApp({ session: 'guest', api: { 'GET solo/sprint/leaderboard': LEADERBOARD } })],
};
export const NoTimes: Story = {
  decorators: [storyApp({ api: { 'GET solo/sprint/leaderboard': NO_SPRINTS } })],
};
export const NoScores: Story = {
  args: { mode: 'highscore', variant: 'rising' },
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
};
