import type { Meta, StoryObj } from '@storybook/angular-vite';
import {
  GUEST_SPRINTS,
  HIGHSCORE_LEADERBOARD,
  LEADERBOARD,
  LEADERBOARD_WITH_YOU,
  NO_SPRINTS,
  SURVIVAL_LEADERBOARD,
} from '../../../stories/sample-data';
import { storyApp } from '../../../stories/story-app';
import { LeaderboardTable } from './leaderboard-table';

const meta: Meta<LeaderboardTable> = {
  title: 'Components/Leaderboard table',
  component: LeaderboardTable,
  decorators: [storyApp({ session: null })],
  args: {
    mode: 'sprint',
    board: LEADERBOARD,
    empty: 'No times yet. Be the first!',
    extras: [],
  },
  render: (args) => ({
    props: args,
    template: `<app-leaderboard-table [mode]="mode" [board]="board" [empty]="empty" [extras]="extras" />`,
  }),
};
export default meta;

type Story = StoryObj<LeaderboardTable>;

// The last time was set before replays were kept.
export const Top: Story = {};
// Points instead of times, and the mods each run was played with
export const PointsWithMods: Story = {
  args: { mode: 'highscore', board: HIGHSCORE_LEADERBOARD, extras: ['mods'] },
};
// The time each run reached, and where it started
export const SurvivalHeadStarts: Story = {
  args: { mode: 'survival', board: SURVIVAL_LEADERBOARD, extras: ['headStart'] },
};
// Your rank below the top when you're not in it
export const WithYou: Story = { args: { board: LEADERBOARD_WITH_YOU } };
// A guest's own times, kept in this browser without replays
export const GuestOwn: Story = { args: { board: GUEST_SPRINTS } };
export const Empty: Story = { args: { board: NO_SPRINTS } };
