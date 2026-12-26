import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect } from 'storybook/test';
import { ON_A_PHONE } from '../../../stories/galaxy';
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
  },
  render: (args) => ({
    props: args,
    template: `<app-leaderboard-table [mode]="mode" [board]="board" [empty]="empty" />`,
  }),
};
export default meta;

type Story = StoryObj<LeaderboardTable>;

export const Top: Story = {};
export const Points: Story = {
  args: { mode: 'highscore', board: HIGHSCORE_LEADERBOARD },
};
export const Survival: Story = {
  args: { mode: 'survival', board: SURVIVAL_LEADERBOARD },
};
export const WithYou: Story = { args: { board: LEADERBOARD_WITH_YOU } };
export const GuestOwn: Story = { args: { board: GUEST_SPRINTS } };
export const OnAPhone: Story = {
  globals: ON_A_PHONE,
  play: async ({ canvas }) => {
    const [watch] = await canvas.findAllByRole('link', { name: 'Watch' });
    await expect(watch.getBoundingClientRect().right).toBeLessThanOrEqual(
      document.documentElement.clientWidth,
    );
  },
};
export const Empty: Story = { args: { board: NO_SPRINTS } };
