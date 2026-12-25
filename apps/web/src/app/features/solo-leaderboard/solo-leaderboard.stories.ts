import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, userEvent } from 'storybook/test';
import {
  HIGHSCORE_LEADERBOARD,
  HIGHSCORE_SEASONS,
  LEADERBOARD,
  NO_SPRINTS,
  SESSIONS,
  SURVIVAL_LEADERBOARD,
  SURVIVAL_SEASONS,
} from '../../../stories/sample-data';
import { ApiError, PENDING, storyApp } from '../../../stories/story-app';
import { withToaster } from '../../../stories/toaster';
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
export const National: Story = {
  decorators: [storyApp({ api: { 'GET solo/sprint/leaderboard': LEADERBOARD } })],
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('tab', { name: 'National (CH)' }));
    await canvas.findByRole('table');
  },
};
export const CountryUnknown: Story = {
  decorators: [
    storyApp({
      api: {
        'POST auth/login': { ...SESSIONS.user, user: { ...SESSIONS.user.user, country: null } },
        'GET solo/sprint/leaderboard': LEADERBOARD,
      },
    }),
  ],
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('tab', { name: 'National' }));
    await canvas.findByText("We couldn't tell which country you're playing from.");
  },
};
export const Me: Story = {
  decorators: [
    storyApp({
      api: { 'GET solo/sprint/leaderboard': NO_SPRINTS, 'GET solo/sprint/mine': LEADERBOARD },
    }),
  ],
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('tab', { name: 'Me' }));
    await canvas.findByRole('table');
  },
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
    ...withToaster,
  ],
  play: async ({ canvas }) => {
    const alert = await canvas.findByRole('alert');
    await expect(alert).toHaveTextContent("The leaderboard couldn't load");
    await expect(alert).toHaveTextContent('Something went wrong.');
    await expect(canvas.getAllByRole('alert')).toHaveLength(1);
  },
};
export const SeasonsFailed: Story = {
  decorators: [
    storyApp({ api: { 'GET solo/sprint/seasons': new ApiError(500, 'Something went wrong.') } }),
  ],
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('alert')).toHaveTextContent(
      "The leaderboard couldn't load. Something went wrong.",
    );
  },
};
