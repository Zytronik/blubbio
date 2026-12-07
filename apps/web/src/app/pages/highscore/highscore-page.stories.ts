import { SPRINT_SETTINGS } from '@blubbio/game';
import type { ModeSettings } from '@blubbio/shared';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import {
  HIGHSCORE_LEADERBOARD,
  HIGHSCORE_MODE_SETTINGS,
  HIGHSCORE_SEASONS,
} from '../../../stories/sample-data';
import { PENDING, storyApp } from '../../../stories/story-app';
import { HighscorePage } from './highscore-page';

function playing(settings: ModeSettings): ReturnType<typeof storyApp> {
  return storyApp({
    api: {
      'GET game-settings/highscore/rising': settings,
      'GET solo/highscore/seasons': HIGHSCORE_SEASONS,
      'GET solo/highscore/leaderboard': HIGHSCORE_LEADERBOARD,
    },
  });
}

const meta: Meta<HighscorePage> = {
  title: 'Pages/Highscore/Page',
  component: HighscorePage,
  parameters: { layout: 'fullscreen' },
};
export default meta;

type Story = StoryObj<HighscorePage>;

export const Lobby: Story = { decorators: [playing(HIGHSCORE_MODE_SETTINGS)] };

export const NoMods: Story = {
  decorators: [
    playing({
      ...HIGHSCORE_MODE_SETTINGS,
      settings: { ...HIGHSCORE_MODE_SETTINGS.settings, mods: SPRINT_SETTINGS.mods },
    }),
  ],
};

export const Loading: Story = {
  decorators: [
    storyApp({
      api: {
        'GET game-settings/highscore/rising': PENDING,
        'GET solo/highscore/seasons': HIGHSCORE_SEASONS,
        'GET solo/highscore/leaderboard': HIGHSCORE_LEADERBOARD,
      },
    }),
  ],
};
