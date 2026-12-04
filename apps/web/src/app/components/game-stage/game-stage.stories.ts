import { SPRINT_SETTINGS, DEFAULT_HANDLING, createGame } from '@blubbio/game';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { storyApp } from '../../../stories/story-app';
import { type GameDriver, GameStage } from './game-stage';

function still(banner: string | null): GameDriver {
  const state = createGame(SPRINT_SETTINGS, DEFAULT_HANDLING, 1);
  return { frame: () => ({ state, t: 0, events: [], banner }) };
}

const meta: Meta<GameStage> = {
  title: 'Components/Game stage',
  component: GameStage,
  decorators: [storyApp({ session: null })],
  parameters: { layout: 'fullscreen' },
  args: { driver: still(null) },
  render: (args) => ({
    props: args,
    template: `<app-game-stage [driver]="driver" />`,
  }),
};
export default meta;

type Story = StoryObj<GameStage>;

export const NewGame: Story = {};
export const WithBanner: Story = { args: { driver: still('Finished!') } };
