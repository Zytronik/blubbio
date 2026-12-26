import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, userEvent, waitFor } from 'storybook/test';
import { GALAXY_PAGE, inTheGalaxy } from '../../../stories/galaxy';
import {
  PROFILE,
  STANDING,
  HIGHSCORE_FULL_LEADERBOARD,
  HIGHSCORE_MODE_SETTINGS,
  HIGHSCORE_SEASONS,
} from '../../../stories/sample-data';
import { ApiError, storyApp } from '../../../stories/story-app';
import { HighscorePage } from './highscore-page';

const API = {
  'GET profiles/Zytronik': { ...PROFILE, ranked: STANDING },
  'GET solo/highscore/seasons': HIGHSCORE_SEASONS,
  'GET solo/highscore/leaderboard': HIGHSCORE_FULL_LEADERBOARD,
};
const SETTINGS = 'GET game-settings/highscore';

const meta: Meta<HighscorePage> = {
  title: 'Pages/Highscore/Page',
  component: HighscorePage,
  parameters: GALAXY_PAGE,
  decorators: inTheGalaxy,
};
export default meta;

type Story = StoryObj<HighscorePage>;

export const Lobby: Story = {
  decorators: [storyApp({ api: { ...API, [SETTINGS]: HIGHSCORE_MODE_SETTINGS } })],
  play: async ({ canvas }) => {
    await canvas.findByRole('heading', { name: 'highscore' });
  },
};
export const Playing: Story = {
  decorators: [storyApp({ api: { ...API, [SETTINGS]: HIGHSCORE_MODE_SETTINGS } })],
  play: async ({ canvas, canvasElement }) => {
    const play = await canvas.findByRole('button', { name: 'play' });
    await waitFor(() => userEvent.click(play));
    await waitFor(() => expect(canvasElement.querySelector('app-game-view')).not.toBeNull());
    await expect(canvasElement.querySelector('app-highscore-lobby')).toBeNull();
  },
};
export const GameNotLoaded: Story = {
  decorators: [storyApp({ api: { ...API, [SETTINGS]: new ApiError(503, 'Back soon.') } })],
  play: async ({ canvas }) => {
    const play = await canvas.findByRole('button', { name: 'play' });
    await waitFor(() => userEvent.click(play));
    await canvas.findByRole('alert');
    await expect(canvas.getByRole('button', { name: 'play' })).toBeEnabled();
  },
};
