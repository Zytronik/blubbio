import type { Meta, StoryObj } from '@storybook/angular-vite';
import { userEvent, within } from 'storybook/test';
import {
  SURVIVAL_HEAD_START_SETTINGS,
  SURVIVAL_LEADERBOARD,
  SURVIVAL_SEASONS,
} from '../../../stories/sample-data';
import { storyApp } from '../../../stories/story-app';
import { SurvivalPage } from './survival-page';

const meta: Meta<SurvivalPage> = {
  title: 'Pages/Survival/Page',
  component: SurvivalPage,
  parameters: { layout: 'fullscreen' },
  decorators: [
    storyApp({
      api: {
        'GET game-settings/survival/headStart': SURVIVAL_HEAD_START_SETTINGS,
        'GET solo/survival/seasons': SURVIVAL_SEASONS,
        'GET solo/survival/leaderboard': SURVIVAL_LEADERBOARD,
      },
    }),
  ],
};
export default meta;

type Story = StoryObj<SurvivalPage>;

// Classic first; the Head start tab shows the start picker and a Start column.
export const Lobby: Story = {};
export const HeadStartTab: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.click(await within(canvasElement).findByRole('tab', { name: 'Head start' }));
  },
};
