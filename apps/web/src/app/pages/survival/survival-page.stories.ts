import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, userEvent, waitFor } from 'storybook/test';
import { GALAXY_PAGE, inTheGalaxy } from '../../../stories/galaxy';
import {
  PROFILE,
  STANDING,
  SURVIVAL_FULL_LEADERBOARD,
  SURVIVAL_MODE_SETTINGS,
  SURVIVAL_SEASONS,
} from '../../../stories/sample-data';
import { ApiError, storyApp } from '../../../stories/story-app';
import { SurvivalPage } from './survival-page';

const API = {
  'GET profiles/Zytronik': { ...PROFILE, ranked: STANDING },
  'GET solo/survival/seasons': SURVIVAL_SEASONS,
  'GET solo/survival/leaderboard': SURVIVAL_FULL_LEADERBOARD,
};
const SETTINGS = 'GET game-settings/survival';

const meta: Meta<SurvivalPage> = {
  title: 'Pages/Survival/Page',
  component: SurvivalPage,
  parameters: GALAXY_PAGE,
  decorators: inTheGalaxy,
};
export default meta;

type Story = StoryObj<SurvivalPage>;

export const Lobby: Story = {
  decorators: [storyApp({ api: { ...API, [SETTINGS]: SURVIVAL_MODE_SETTINGS } })],
  play: async ({ canvas }) => {
    await canvas.findByRole('heading', { name: 'survival' });
  },
};
export const Playing: Story = {
  decorators: [storyApp({ api: { ...API, [SETTINGS]: SURVIVAL_MODE_SETTINGS } })],
  play: async ({ canvas, canvasElement }) => {
    const play = await canvas.findByRole('button', { name: 'play' });
    await waitFor(() => userEvent.click(play));
    await waitFor(() => expect(canvasElement.querySelector('app-game-view')).not.toBeNull());
    await expect(canvasElement.querySelector('app-survival-lobby')).toBeNull();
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
