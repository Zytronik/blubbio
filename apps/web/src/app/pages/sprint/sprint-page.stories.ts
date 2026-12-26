import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, userEvent, waitFor } from 'storybook/test';
import { GALAXY_PAGE, inTheGalaxy } from '../../../stories/galaxy';
import {
  PROFILE,
  STANDING,
  SPRINT_FULL_LEADERBOARD,
  SPRINT_MODE_SETTINGS,
  SPRINT_SEASONS,
} from '../../../stories/sample-data';
import { ApiError, storyApp } from '../../../stories/story-app';
import { SprintPage } from './sprint-page';

const API = {
  'GET profiles/Zytronik': { ...PROFILE, ranked: STANDING },
  'GET solo/sprint/seasons': SPRINT_SEASONS,
  'GET solo/sprint/leaderboard': SPRINT_FULL_LEADERBOARD,
};
const SETTINGS = 'GET game-settings/sprint';

const meta: Meta<SprintPage> = {
  title: 'Pages/Sprint/Page',
  component: SprintPage,
  parameters: GALAXY_PAGE,
  decorators: inTheGalaxy,
};
export default meta;

type Story = StoryObj<SprintPage>;

export const Lobby: Story = {
  decorators: [storyApp({ api: { ...API, [SETTINGS]: SPRINT_MODE_SETTINGS } })],
  play: async ({ canvas }) => {
    await canvas.findByRole('heading', { name: 'sprint' });
  },
};
export const Playing: Story = {
  decorators: [storyApp({ api: { ...API, [SETTINGS]: SPRINT_MODE_SETTINGS } })],
  play: async ({ canvas, canvasElement }) => {
    const play = await canvas.findByRole('button', { name: 'play' });
    await waitFor(() => userEvent.click(play));
    await waitFor(() => expect(canvasElement.querySelector('app-game-view')).not.toBeNull());
    await expect(canvasElement.querySelector('app-sprint-lobby')).toBeNull();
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
