import type { Meta, StoryObj } from '@storybook/angular-vite';
import {
  GUEST_SPRINTS,
  LEADERBOARD,
  LEADERBOARD_WITH_YOU,
  NO_SPRINTS,
} from '../../../../stories/sample-data';
import { storyApp } from '../../../../stories/story-app';
import { LeaderboardTable } from './leaderboard-table';

const meta: Meta<LeaderboardTable> = {
  title: 'Pages/Sprint/Leaderboard table',
  component: LeaderboardTable,
  decorators: [storyApp({ session: null })],
  args: { board: LEADERBOARD, empty: 'No times yet. Be the first!' },
  render: (args) => ({
    props: args,
    template: `<app-leaderboard-table [board]="board" [empty]="empty" />`,
  }),
};
export default meta;

type Story = StoryObj<LeaderboardTable>;

// The last time was set before replays were kept.
export const Top: Story = {};
// Your rank below the top when you're not in it
export const WithYou: Story = { args: { board: LEADERBOARD_WITH_YOU } };
// A guest's own times, kept in this browser without replays
export const GuestOwn: Story = { args: { board: GUEST_SPRINTS } };
export const Empty: Story = { args: { board: NO_SPRINTS } };
