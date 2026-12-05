import type { Meta, StoryObj } from '@storybook/angular-vite';
import { userEvent, within } from 'storybook/test';
import {
  HIGHSCORE_LEADERBOARD,
  HIGHSCORE_MODE_SETTINGS,
  HIGHSCORE_SEASONS,
} from '../../../stories/sample-data';
import { storyApp } from '../../../stories/story-app';
import { HighscorePage } from './highscore-page';

const meta: Meta<HighscorePage> = {
  title: 'Pages/Highscore/Page',
  component: HighscorePage,
  parameters: { layout: 'fullscreen' },
  decorators: [
    storyApp({
      api: {
        'GET game-settings/highscore/mods': HIGHSCORE_MODE_SETTINGS,
        'GET solo/highscore/seasons': HIGHSCORE_SEASONS,
        'GET solo/highscore/leaderboard': HIGHSCORE_LEADERBOARD,
      },
    }),
  ],
};
export default meta;

type Story = StoryObj<HighscorePage>;

// Steady first; the Mods tab shows the mod picker and a Mods column.
export const Lobby: Story = {};
export const ModsTab: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.click(await within(canvasElement).findByRole('tab', { name: 'Mods' }));
  },
};
