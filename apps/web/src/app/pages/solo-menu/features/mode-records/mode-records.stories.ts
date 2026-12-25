import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, userEvent, waitFor } from 'storybook/test';
import { onPaper } from '../../../../../stories/galaxy';
import {
  HIGHSCORE_LEADERBOARD,
  HIGHSCORE_SEASONS,
  LEADERBOARD,
  LEADERBOARD_WITH_YOU,
  NO_SPRINTS,
  SPRINT_SEASONS,
} from '../../../../../stories/sample-data';
import { ApiError, PENDING, storyApp } from '../../../../../stories/story-app';
import { saveGuestBest } from '../../../../core/game/guest-bests';
import { removeStored } from '../../../../core/storage/storage';
import { ModeRecords } from './mode-records';

const BOARD = 'GET solo/sprint/leaderboard';

const meta: Meta<ModeRecords> = {
  title: 'Pages/Solo menu/Features/Mode records',
  component: ModeRecords,
  decorators: onPaper,
  args: { mode: 'sprint' },
};
export default meta;

type Story = StoryObj<ModeRecords>;

export const Loaded: Story = {
  decorators: [storyApp({ api: { [BOARD]: LEADERBOARD } })],
  play: async ({ canvas }) => {
    await canvas.findByText('simitomorrow');
    await canvas.findByText('0:41.087');
  },
};
export const Points: Story = {
  args: { mode: 'highscore' },
  decorators: [
    storyApp({
      api: {
        'GET solo/highscore/seasons': HIGHSCORE_SEASONS,
        'GET solo/highscore/leaderboard': HIGHSCORE_LEADERBOARD,
      },
    }),
  ],
  play: async ({ canvas }) => {
    await expect(await canvas.findAllByText('48,210')).toHaveLength(2);
  },
};
export const YouAreFurtherDown: Story = {
  decorators: [storyApp({ api: { [BOARD]: LEADERBOARD_WITH_YOU } })],
  play: async ({ canvas }) => {
    await canvas.findByText('1:11.560');
  },
};
export const NoGamesYet: Story = {
  decorators: [storyApp({ api: { [BOARD]: NO_SPRINTS } })],
  play: async ({ canvas }) => {
    await canvas.findByText('Be the first!');
    await canvas.findByText('No games yet');
  },
};
export const Guest: Story = {
  beforeEach: () => {
    removeStored('blubbio.sprints');
    saveGuestBest('sprint', {
      result: 62_500,
      shotsPerSecond: 1.4,
      headStart: 0,
      achievedAt: '2026-07-01T10:00:00.000Z',
      seasonId: SPRINT_SEASONS[0]?.id ?? 1,
    });
    return (): void => removeStored('blubbio.sprints');
  },
  decorators: [storyApp({ session: 'guest', api: { [BOARD]: LEADERBOARD } })],
  play: async ({ canvas }) => {
    await canvas.findByText('1:02.500');
    await canvas.findByText('In this browser');
  },
};
export const Loading: Story = {
  decorators: [storyApp({ api: { [BOARD]: PENDING } })],
  play: async ({ canvas }) => {
    await canvas.findByRole('status', { name: 'Loading the records' });
  },
};

let tries = 0;

export const LoadedOnTheSecondTry: Story = {
  beforeEach: () => {
    tries = 0;
  },
  decorators: [
    storyApp({
      api: {
        [BOARD]: (): unknown => (tries++ === 0 ? new ApiError(503, 'Back soon.') : LEADERBOARD),
      },
    }),
  ],
  play: async ({ canvas }) => {
    await canvas.findByRole('alert');
    await userEvent.click(canvas.getByRole('button', { name: 'try again' }));
    await canvas.findByText('simitomorrow');
  },
};
export const TryingAgain: Story = {
  beforeEach: () => {
    tries = 0;
  },
  decorators: [
    storyApp({
      api: {
        [BOARD]: (): unknown => (tries++ === 0 ? new ApiError(503, 'Back soon.') : PENDING),
      },
    }),
  ],
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'try again' }));
    const retry = canvas.getByRole('button', { name: 'try again' });
    await waitFor(() => expect(retry).toHaveAttribute('aria-busy', 'true'));
    await expect(retry).toHaveFocus();
  },
};
export const NotLoaded: Story = {
  decorators: [storyApp({ api: { [BOARD]: new ApiError(503, 'Back soon.') } })],
  play: async ({ canvas }) => {
    await canvas.findByRole('alert');
  },
};
