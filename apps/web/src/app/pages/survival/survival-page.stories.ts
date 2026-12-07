import type { ModeSettings } from '@blubbio/shared';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import {
  SURVIVAL_HEAD_START_SETTINGS,
  SURVIVAL_LEADERBOARD,
  SURVIVAL_MODE_SETTINGS,
  SURVIVAL_SEASONS,
} from '../../../stories/sample-data';
import { PENDING, storyApp } from '../../../stories/story-app';
import { SurvivalPage } from './survival-page';

function playing(settings: ModeSettings): ReturnType<typeof storyApp> {
  return storyApp({
    api: {
      'GET game-settings/survival/classic': settings,
      'GET solo/survival/seasons': SURVIVAL_SEASONS,
      'GET solo/survival/leaderboard': SURVIVAL_LEADERBOARD,
    },
  });
}

const meta: Meta<SurvivalPage> = {
  title: 'Pages/Survival/Page',
  component: SurvivalPage,
  parameters: { layout: 'fullscreen' },
};
export default meta;

type Story = StoryObj<SurvivalPage>;

export const Lobby: Story = { decorators: [playing(SURVIVAL_MODE_SETTINGS)] };

export const HeadStarts: Story = { decorators: [playing(SURVIVAL_HEAD_START_SETTINGS)] };

export const Loading: Story = {
  decorators: [
    storyApp({
      api: {
        'GET game-settings/survival/classic': PENDING,
        'GET solo/survival/seasons': SURVIVAL_SEASONS,
        'GET solo/survival/leaderboard': SURVIVAL_LEADERBOARD,
      },
    }),
  ],
};
