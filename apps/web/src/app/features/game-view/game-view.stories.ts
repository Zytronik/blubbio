import type { Meta, StoryObj } from '@storybook/angular-vite';
import { NO_OPTIONS } from '@blubbio/game';
import {
  HIGHSCORE_MODE_SETTINGS,
  SPRINT_MODE_SETTINGS,
  SURVIVAL_HEAD_START_SETTINGS,
} from '../../../stories/sample-data';
import { storyApp } from '../../../stories/story-app';
import { GameView } from './game-view';

const meta: Meta<GameView> = {
  title: 'Features/Game view',
  component: GameView,
  decorators: [storyApp({ session: 'guest' })],
  parameters: { layout: 'fullscreen' },
  args: { mode: 'sprint', settings: SPRINT_MODE_SETTINGS, options: NO_OPTIONS },
  render: (args) => ({
    props: args,
    template: `<app-game-view [mode]="mode" [settings]="settings" [options]="options" />`,
  }),
};
export default meta;

type Story = StoryObj<GameView>;

export const Sprint: Story = {};
export const HighscoreWithMods: Story = {
  args: {
    mode: 'highscore',
    settings: HIGHSCORE_MODE_SETTINGS,
    options: { mods: ['noAimLine'], headStart: 0 },
  },
};
export const SurvivalHeadStart: Story = {
  args: {
    mode: 'survival',
    settings: SURVIVAL_HEAD_START_SETTINGS,
    options: { mods: [], headStart: 120_000 },
  },
};
