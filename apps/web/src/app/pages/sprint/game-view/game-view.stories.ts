import type { Meta, StoryObj } from '@storybook/angular-vite';
import { storyApp } from '../../../../stories/story-app';
import { GameView } from './game-view';

const meta: Meta<GameView> = {
  title: 'Pages/Sprint/Game view',
  component: GameView,
  decorators: [storyApp({ session: 'guest' })],
  parameters: { layout: 'fullscreen' },
  args: { mode: 'sprint' },
  render: (args) => ({
    props: args,
    template: `<app-game-view [mode]="mode" />`,
  }),
};
export default meta;

type Story = StoryObj<GameView>;

// Plays with the default controls: arrow keys to aim, space to shoot.
export const Sprint: Story = {};
