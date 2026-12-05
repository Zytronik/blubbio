import type { Meta, StoryObj } from '@storybook/angular-vite';
import { HIGHSCORE_MODE_SETTINGS, SPRINT_MODE_SETTINGS } from '../../../stories/sample-data';
import { storyApp } from '../../../stories/story-app';
import { GameView } from './game-view';

const meta: Meta<GameView> = {
  title: 'Components/Game view',
  component: GameView,
  decorators: [storyApp({ session: 'guest' })],
  parameters: { layout: 'fullscreen' },
  args: { mode: 'sprint', settings: SPRINT_MODE_SETTINGS, mods: [] },
  render: (args) => ({
    props: args,
    template: `<app-game-view [mode]="mode" [settings]="settings" [mods]="mods" />`,
  }),
};
export default meta;

type Story = StoryObj<GameView>;

// Plays with the default controls: arrow keys to aim, space to shoot.
export const Sprint: Story = {};
// Counts down from 2:00 and counts points, with no aim line.
export const HighscoreWithMods: Story = {
  args: { mode: 'highscore', settings: HIGHSCORE_MODE_SETTINGS, mods: ['noAimLine'] },
};
