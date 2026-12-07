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
  title: 'Features/Leaderboard table',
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

export const Top: Story = {};
export const PointsWithMods: Story = {
  args: { mode: 'highscore', board: HIGHSCORE_LEADERBOARD, extras: ['mods'] },
};
export const SurvivalHeadStarts: Story = {
  args: { mode: 'survival', board: SURVIVAL_LEADERBOARD, extras: ['headStart'] },
};
export const WithYou: Story = { args: { board: LEADERBOARD_WITH_YOU } };
export const GuestOwn: Story = { args: { board: GUEST_SPRINTS } };
export const Empty: Story = { args: { board: NO_SPRINTS } };
