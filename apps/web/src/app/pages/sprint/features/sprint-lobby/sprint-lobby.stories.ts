import { inject } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { expect, waitFor, within } from 'storybook/test';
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
  SPRINT_BELOW_THE_LIST,
  SPRINT_FULL_LEADERBOARD,
  SPRINT_MODE_SETTINGS,
  SPRINT_SEASONS,
} from '../../../../../stories/sample-data';
import { PHONE, TABLET, deviceWith } from '../../../../../stories/play-device';
import { cannotPlay, rightOf, showsEveryRun } from '../../../../../stories/solo-lobby';
import { ApiError, PENDING, storyApp } from '../../../../../stories/story-app';
import { SoloRun } from '../../../../core/game/solo-run';
import { WikiSettingsStore } from '../../../../core/wiki/wiki-settings.store';
import { SprintLobby } from './sprint-lobby';

const BOARD = 'GET solo/sprint/leaderboard';
const API = {
  'GET profiles/Zytronik': { ...PROFILE, ranked: STANDING },
  'GET solo/sprint/seasons': SPRINT_SEASONS,
  [BOARD]: SPRINT_FULL_LEADERBOARD,
  'GET game-settings/sprint': SPRINT_MODE_SETTINGS,
};

function lobby(api: object = {}): ReturnType<typeof storyApp>[] {
  return [storyApp({ api: { ...API, ...api } })];
}

const meta: Meta<SprintLobby> = {
  title: 'Pages/Sprint/Features/Sprint lobby',
  component: SprintLobby,
  parameters: GALAXY_PAGE,
  decorators: [moduleMetadata({ providers: [SoloRun] }), ...inTheGalaxy],
};
export default meta;

type Story = StoryObj<SprintLobby>;

const cardOf = (list: HTMLElement): HTMLElement => list.closest<HTMLElement>('[data-paper]')!;

export const Loaded: Story = {
  decorators: lobby(),
  play: async ({ canvas }) => {
    const best = canvas.getByRole('region', { name: 'Your best' });
    await within(best).findByText('0:50.162');
    await within(best).findByText('#6 global');
    await canvas.findByText('100');
    const card = cardOf(canvas.getByRole('region', { name: 'Fastest sprints' }));
    await waitFor(() =>
      expect(rightOf(canvas.getByRole('link', { name: 'Back' }))).toBeCloseTo(rightOf(card), 0),
    );
    await expect(canvas.queryByText(/restart/i)).toBeNull();
  },
};

export const OnATabletSideways: Story = {
  globals: ON_A_TABLET_SIDEWAYS,
  decorators: lobby(),
  play: showsEveryRun('Fastest sprints'),
};
export const YouAreFurtherDown: Story = {
  decorators: lobby({ [BOARD]: SPRINT_BELOW_THE_LIST }),
  play: async (context) => {
    await context.canvas.findByText('#87 global');
    await showsEveryRun('Fastest sprints')(context);
  },
};
export const YouAreFurtherDownInALowWindow: Story = {
  globals: IN_A_LOW_WINDOW,
  decorators: lobby({ [BOARD]: SPRINT_BELOW_THE_LIST }),
  play: showsEveryRun('Fastest sprints'),
};
export const Loading: Story = {
  decorators: lobby({ [BOARD]: PENDING }),
  play: async ({ canvas }) => {
    await canvas.findByRole('status', { name: 'Loading your best' });
    await canvas.findByRole('status', { name: 'Loading the leaderboard' });
  },
};
export const GoalNotLoadedYet: Story = {
  decorators: lobby({ 'GET game-settings/sprint': PENDING }),
  play: async ({ canvas }) => {
    await canvas.findByText('…');
  },
};
export const GoalLoadedOnTheNextVisit: Story = {
  beforeEach: startOver,
  decorators: [
    storyApp({
      init: () => void inject(WikiSettingsStore),
      api: { ...API, 'GET game-settings/sprint': failsOnce(SPRINT_MODE_SETTINGS) },
    }),
  ],
  play: async ({ canvas }) => {
    await canvas.findByText('100');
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
    const card = cardOf(canvas.getByRole('region', { name: 'Fastest sprints' }));
    await expect(smallestGap([blocked, card])).toBeGreaterThan(8);
    await cannotPlay(context);
  },
};
export const OnATablet: Story = {
  globals: ON_A_TABLET,
  decorators: lobby(),
  play: async ({ canvas }) => {
    const best = canvas.getByRole('region', { name: 'Your best' });
    const time = await within(best).findByText('0:50.162');
    const play = canvas.getByRole('button', { name: 'play' });
    const card = cardOf(canvas.getByRole('region', { name: 'Fastest sprints' }));
    await waitFor(() =>
      expect(play.getBoundingClientRect().top).toBeGreaterThan(time.getBoundingClientRect().bottom),
    );
    await expect(smallestGap([play, card])).toBeGreaterThan(16);
  },
};
export const InALowWindow: Story = {
  globals: IN_A_LOW_WINDOW,
  decorators: lobby(),
  play: showsEveryRun('Fastest sprints'),
};
