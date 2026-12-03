import { SPRINT_SETTINGS } from '@blubbio/game';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { storyApp } from '../../../../stories/story-app';
import { GameView } from './game-view';

const meta: Meta<GameView> = {
  title: 'Pages/Sprint/Game view',
  component: GameView,
  decorators: [storyApp({ session: 'guest' })],
  parameters: { layout: 'fullscreen' },
  args: { settings: SPRINT_SETTINGS },
  render: (args) => ({
    props: args,
    template: `<app-game-view [settings]="settings" />`,
  }),
};
export default meta;

type Story = StoryObj<GameView>;

// Plays with the default controls: arrow keys to aim, space to shoot.
export const Sprint: Story = {};
