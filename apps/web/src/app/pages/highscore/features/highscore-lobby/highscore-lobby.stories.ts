import { inject } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { expect, fireEvent, userEvent, waitFor, within } from 'storybook/test';
import { visitWith } from '../../../../../stories/desktop-app';
import { failsOnce, startOver } from '../../../../../stories/fails-once';
import {
  GALAXY_PAGE,
  IN_A_LOW_WINDOW,
  ON_A_PHONE,
  ON_A_TABLET,
  ON_A_TABLET_SIDEWAYS,
  inTheGalaxy,
  smallestGap,
} from '../../../../../stories/galaxy';
import {
  PROFILE,
  STANDING,
  HIGHSCORE_BELOW_THE_LIST,
  HIGHSCORE_FULL_LEADERBOARD,
  HIGHSCORE_MODE_SETTINGS,
  HIGHSCORE_SEASONS,
} from '../../../../../stories/sample-data';
import { PHONE, TABLET, TABLET_WITH_A_MOUSE, deviceWith } from '../../../../../stories/play-device';
import { cannotPlay, rightOf, showsEveryRun } from '../../../../../stories/solo-lobby';
import { ApiError, PENDING, storyApp } from '../../../../../stories/story-app';
import { SoloRun } from '../../../../core/game/solo-run';
import { WikiSettingsStore } from '../../../../core/wiki/wiki-settings.store';
import { HighscoreLobby } from './highscore-lobby';

const BOARD = 'GET solo/highscore/leaderboard';
const API = {
  'GET profiles/Zytronik': { ...PROFILE, ranked: STANDING },
  'GET solo/highscore/seasons': HIGHSCORE_SEASONS,
  [BOARD]: HIGHSCORE_FULL_LEADERBOARD,
  'GET game-settings/highscore': HIGHSCORE_MODE_SETTINGS,
};

function lobby(api: object = {}): ReturnType<typeof storyApp>[] {
  return [storyApp({ api: { ...API, ...api } })];
}

const meta: Meta<HighscoreLobby> = {
  title: 'Pages/Highscore/Features/Highscore lobby',
  component: HighscoreLobby,
  parameters: GALAXY_PAGE,
  decorators: [moduleMetadata({ providers: [SoloRun] }), ...inTheGalaxy],
};
export default meta;

type Story = StoryObj<HighscoreLobby>;

export const Loaded: Story = {
  decorators: lobby(),
  play: async ({ canvas }) => {
    const best = canvas.getByRole('region', { name: 'Your best' });
    await within(best).findByText('89,260');
    await within(best).findByText('#6 global');
    await canvas.findByText('2 minutes');
    const scores = canvas.getByRole('region', { name: 'Highest scores' });
    await waitFor(() =>
      expect(rightOf(canvas.getByRole('link', { name: 'Back' }))).toBeCloseTo(rightOf(scores), 0),
    );
    await expect(canvas.queryByText(/restart/i)).toBeNull();
  },
};

export const OnATabletSideways: Story = {
  globals: ON_A_TABLET_SIDEWAYS,
  decorators: lobby(),
  play: showsEveryRun('Highest scores'),
};
export const YouAreFurtherDown: Story = {
  decorators: lobby({ [BOARD]: HIGHSCORE_BELOW_THE_LIST }),
  play: async (context) => {
    await context.canvas.findByText('#64 global');
    await showsEveryRun('Highest scores')(context);
  },
};
export const YouAreFurtherDownInALowWindow: Story = {
  globals: IN_A_LOW_WINDOW,
  decorators: lobby({ [BOARD]: HIGHSCORE_BELOW_THE_LIST }),
  play: showsEveryRun('Highest scores'),
};
export const Loading: Story = {
  decorators: lobby({ [BOARD]: PENDING }),
  play: async ({ canvas }) => {
    await canvas.findByRole('status', { name: 'Loading your best' });
    await canvas.findByRole('status', { name: 'Loading the leaderboard' });
  },
};
export const LimitNotLoadedYet: Story = {
  decorators: lobby({ 'GET game-settings/highscore': PENDING }),
  play: async ({ canvas }) => {
    await canvas.findByText('…');
  },
};
export const LimitLoadedOnTheNextVisit: Story = {
  beforeEach: startOver,
  decorators: [
    storyApp({
      init: () => void inject(WikiSettingsStore),
      api: { ...API, 'GET game-settings/highscore': failsOnce(HIGHSCORE_MODE_SETTINGS) },
    }),
  ],
  play: async ({ canvas }) => {
    await canvas.findByText('2 minutes');
  },
};
export const NotLoaded: Story = {
  decorators: lobby({ [BOARD]: new ApiError(503, 'Back soon.') }),
  play: async ({ canvas }) => {
    await waitFor(() =>
      expect(canvas.getAllByRole('button', { name: 'try again' })).toHaveLength(2),
    );
    await expect(canvas.getByRole('button', { name: 'play' })).toBeEnabled();
  },
};

export const OnAPhone: Story = {
  globals: ON_A_PHONE,
  decorators: lobby(),
  beforeEach: () => deviceWith(PHONE),
  play: async (context) => {
    await context.canvas.findByText(/too small to play/);
    await cannotPlay(context);
  },
};
export const OnATabletWithoutAKeyboard: Story = {
  globals: ON_A_TABLET_SIDEWAYS,
  decorators: lobby(),
  beforeEach: () => deviceWith(TABLET),
  play: async (context) => {
    const { canvas } = context;
    const blocked = await canvas.findByText(/need a keyboard/);
    const scores = canvas.getByRole('region', { name: 'Highest scores' });
    await expect(smallestGap([blocked, scores])).toBeGreaterThan(8);
    await cannotPlay(context);
  },
};
export const OnATablet: Story = {
  globals: ON_A_TABLET,
  decorators: lobby(),
  play: async ({ canvas }) => {
    const best = canvas.getByRole('region', { name: 'Your best' });
    await within(best).findByText('89,260');
    const play = canvas.getByRole('button', { name: 'play' });
    const scores = canvas.getByRole('region', { name: 'Highest scores' });
    await waitFor(() => expect(smallestGap([best, play, scores])).toBeGreaterThan(16));
  },
};
export const InALowWindow: Story = {
  globals: IN_A_LOW_WINDOW,
  decorators: lobby(),
  play: showsEveryRun('Highest scores'),
};

export const PhoneWithAKeyboard: Story = {
  decorators: lobby(),
  beforeEach: () => deviceWith(PHONE),
  play: async (context) => {
    await context.canvas.findByText(/too small to play/);
    await userEvent.keyboard('a');
    await expect(context.canvas.getByText(/too small to play/)).toBeInTheDocument();
    await cannotPlay(context);
  },
};
export const PhoneWithAMouse: Story = {
  decorators: lobby(),
  beforeEach: () => {
    const leave = visitWith('Mozilla/5.0 (Linux; Android 16; Pixel 10) Chrome/156.0.0.0 Mobile');
    const restore = deviceWith({ 'min-device': false, 'any-hover': true });
    return () => {
      leave();
      restore();
    };
  },
  play: async (context) => {
    await context.canvas.findByText(/too small to play/);
    await cannotPlay(context);
  },
};
export const ComputerZoomedIn: Story = {
  decorators: lobby(),
  beforeEach: () => deviceWith({ 'min-device': false, '(pointer: coarse)': false }),
  play: async ({ canvas }) => {
    await canvas.findByRole('button', { name: 'play' });
    await expect(canvas.queryByText(/too small to play/)).toBeNull();
  },
};
export const TabletWithAMouse: Story = {
  decorators: lobby(),
  beforeEach: () => deviceWith(TABLET_WITH_A_MOUSE),
  play: async (context) => {
    await context.canvas.findByText(/need a keyboard/);
    await cannotPlay(context);
  },
};
export const TabletThatGetsAKeyboard: Story = {
  decorators: lobby(),
  beforeEach: () => deviceWith(TABLET),
  play: async (context) => {
    const { canvas } = context;
    await canvas.findByText(/need a keyboard/);
    await cannotPlay(context);
    await fireEvent.keyDown(document.body, { key: 'Unidentified', code: '' });
    await expect(canvas.queryByRole('button', { name: 'play' })).toBeNull();
    await userEvent.keyboard('a');
    await canvas.findByRole('button', { name: 'play' });
  },
};
