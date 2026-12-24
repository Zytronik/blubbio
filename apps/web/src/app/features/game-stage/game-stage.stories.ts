import {
  DEFAULT_HANDLING,
  type GameSettings,
  type GameState,
  RAINBOW,
  SPRINT_SETTINGS,
  VERSUS_SETTINGS,
  createGame,
  step,
} from '@blubbio/game';
import { DEFAULT_SETTINGS } from '@blubbio/shared';
import { signal } from '@angular/core';
import { type Meta, type StoryObj, applicationConfig } from '@storybook/angular-vite';
import { expect } from 'storybook/test';
import { HIGHSCORE_MODE_SETTINGS, SURVIVAL_MODE_SETTINGS } from '../../../stories/sample-data';
import { expectNameBelowBoard } from '../../../stories/board-name';
import { storyApp } from '../../../stories/story-app';
import { SettingsStore } from '../../core/settings/settings.store';
import { type GameDriver, GameStage } from './game-stage';

function shown(state: GameState, banner: string | null = null, t = 0): GameDriver {
  return { frame: () => ({ state, t, events: [], banner }) };
}

function still(banner: string | null, settings: GameSettings = SPRINT_SETTINGS, t = 0): GameDriver {
  return shown(createGame(settings, DEFAULT_HANDLING, 1), banner, t);
}

const BURNING = { ...VERSUS_SETTINGS, burning: { ...VERSUS_SETTINGS.burning, perBag: 4 } };

const meta: Meta<GameStage> = {
  title: 'Features/Game stage',
  component: GameStage,
  decorators: [storyApp({ session: null })],
  parameters: { layout: 'fullscreen' },
  args: { mode: 'sprint', driver: still(null), player: 'Zytronik', own: false },
  render: (args) => ({
    props: args,
    template: `<app-game-stage [mode]="mode" [driver]="driver" [player]="player" [own]="own" />`,
  }),
};
export default meta;

type Story = StoryObj<GameStage>;

export const NewGame: Story = {
  play: async ({ canvas, canvasElement }) => {
    await expectNameBelowBoard(canvasElement, 'Zytronik');
    await expect(canvas.getByRole('link', { name: 'Zytronik' })).toBeInTheDocument();
  },
};
export const OwnGame: Story = {
  args: { own: true },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('Zytronik')).toBeInTheDocument();
    await expect(canvas.queryByRole('link', { name: 'Zytronik' })).toBeNull();
  },
};
export const WithBanner: Story = { args: { driver: still('Finished!') } };
export const Highscore: Story = {
  args: { mode: 'highscore', driver: still(null, HIGHSCORE_MODE_SETTINGS.settings, 45_000) },
};
export const OwnBubbleColors: Story = {
  decorators: [
    applicationConfig({
      providers: [
        {
          provide: SettingsStore,
          useValue: {
            settings: signal({
              ...DEFAULT_SETTINGS,
              bubbles: { own: true, hue: 200, colorfulness: 100 },
            }),
          },
        },
      ],
    }),
  ],
};
export const Survival: Story = {
  args: { mode: 'survival', driver: still(null, SURVIVAL_MODE_SETTINGS.settings, 95_000) },
};
export const BurningBubbles: Story = {
  args: {
    driver: shown(step(createGame(BURNING, DEFAULT_HANDLING, 3), { t: 0, type: 'hold' }).state),
  },
};

const JOKER = createGame(VERSUS_SETTINGS, DEFAULT_HANDLING, 3);

export const RainbowMeter: Story = {
  args: {
    driver: shown({
      ...JOKER,
      rainbow: 200,
      current: { color: RAINBOW, burning: false },
      board: {
        ...JOKER.board,
        rows: JOKER.board.rows.map((cells, row) =>
          row === 6 ? cells.map((cell, col) => (col === 3 ? RAINBOW : cell)) : cells,
        ),
      },
    }),
  },
};

export const Combo: Story = {
  args: { driver: shown({ ...JOKER, combo: 4 }) },
};
