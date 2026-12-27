import { inject } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, fireEvent, waitFor } from 'storybook/test';
import {
  GALAXY_PAGE,
  IN_A_LOW_WINDOW,
  ON_A_PHONE,
  ON_A_TABLET,
  ON_A_TABLET_SIDEWAYS,
  inTheGalaxy,
} from '../../../../../stories/galaxy';
import { PHONE, TABLET, deviceWith } from '../../../../../stories/play-device';
import { IN_THE_QUEUE } from '../../../../../stories/ranked-queue';
import {
  RANKED_BELOW_THE_LIST,
  RETURNING_STANDING,
  STANDING,
  TOP_STANDING,
  UNRANKED_STANDING,
} from '../../../../../stories/sample-data';
import { showsEveryRun } from '../../../../../stories/solo-lobby';
import { ApiError, PENDING, storyApp } from '../../../../../stories/story-app';
import { hasLanded } from '../../../../core/galaxy/has-landed';
import { RankedStore } from '../../../../core/ranked/ranked.store';
import { RankedLobby } from './ranked-lobby';

const API = {
  'GET ranked/me': STANDING,
  'GET ranked/leaderboard': RANKED_BELOW_THE_LIST,
};
const WATCHED = { 'ranked:watch': { queued: 3, playing: 4, waited: null } };

async function watching(): Promise<void> {
  await inject(RankedStore).watch();
}

function lobby(api: object = {}): ReturnType<typeof storyApp>[] {
  return [storyApp({ api: { ...API, ...api }, socket: WATCHED, init: watching })];
}

const meta: Meta<RankedLobby> = {
  title: 'Pages/Ranked/Features/Ranked lobby',
  component: RankedLobby,
  parameters: GALAXY_PAGE,
  decorators: inTheGalaxy,
};
export default meta;

type Story = StoryObj<RankedLobby>;

export const Loaded: Story = {
  decorators: lobby(),
  play: async (context) => {
    const { canvas } = context;
    await canvas.findByRole('region', { name: 'Your rank' });
    await canvas.findByText('enter find a match');
    await showsEveryRun('Best players', 11)(context);
  },
};
export const Searching: Story = {
  decorators: [storyApp({ ...IN_THE_QUEUE, api: API })],
  play: async ({ canvas }) => {
    await canvas.findByRole('timer');
    await canvas.findByText('enter leave queue');
  },
};
export const EnterJoinsTheQueue: Story = {
  decorators: [
    storyApp({
      api: API,
      socket: { ...WATCHED, 'ranked:join': { ok: true } },
      init: watching,
    }),
  ],
  play: async ({ canvas }) => {
    const find = await canvas.findByRole('button', { name: 'find a match' });
    await waitFor(() => expect(hasLanded(find)).toBe(true));
    await fireEvent.keyDown(document.body, { key: 'Enter', code: 'Enter' });
    await canvas.findByRole('timer', {}, { timeout: 5000 });
  },
};
export const NewPlayer: Story = {
  decorators: lobby({ 'GET ranked/me': UNRANKED_STANDING }),
};
export const BackFromAway: Story = { decorators: lobby({ 'GET ranked/me': RETURNING_STANDING }) };
export const HighestRank: Story = { decorators: lobby({ 'GET ranked/me': TOP_STANDING }) };
export const AfterAMatch: Story = {
  decorators: [
    storyApp({
      api: API,
      socket: WATCHED,
      init: async () => {
        const ranked = inject(RankedStore);
        await ranked.watch();
        ranked.result.set({
          won: true,
          change: 52,
          before: { ...STANDING, rating: 1460, rank: 'b_minus' },
          after: STANDING,
        });
      },
    }),
  ],
  play: async ({ canvas }) => {
    await canvas.findByText('Victory +52');
    await canvas.findByRole('button', { name: 'play again' });
  },
};
export const Guest: Story = {
  decorators: [storyApp({ session: 'guest', api: API, socket: WATCHED })],
  play: async ({ canvas }) => {
    await canvas.findByText(/Make an account to play ranked/);
    await expect(canvas.queryByRole('button', { name: 'find a match' })).toBeNull();
  },
};
export const Loading: Story = {
  decorators: lobby({
    'GET ranked/me': PENDING,
    'GET ranked/leaderboard': PENDING,
  }),
  play: async ({ canvas }) => {
    await canvas.findByRole('status', { name: 'Loading your rank' });
    await canvas.findByRole('status', { name: 'Loading the leaderboard' });
  },
};
export const NotLoaded: Story = {
  decorators: lobby({
    'GET ranked/me': new ApiError(503, 'Back soon.'),
    'GET ranked/leaderboard': new ApiError(503, 'Back soon.'),
  }),
  play: async ({ canvas }) => {
    await waitFor(() =>
      expect(canvas.getAllByRole('button', { name: 'try again' })).toHaveLength(2),
    );
    await expect(canvas.getByRole('button', { name: 'find a match' })).toBeEnabled();
  },
};
export const InALowWindow: Story = {
  globals: IN_A_LOW_WINDOW,
  decorators: lobby(),
  play: showsEveryRun('Best players', 11),
};
export const OnATabletSideways: Story = {
  globals: ON_A_TABLET_SIDEWAYS,
  decorators: lobby(),
  play: showsEveryRun('Best players', 11),
};
export const OnATabletWithoutAKeyboard: Story = {
  globals: ON_A_TABLET,
  beforeEach: () => deviceWith(TABLET),
  decorators: lobby(),
  play: async ({ canvas }) => {
    await canvas.findByText(/keyboard/);
    await expect(canvas.queryByRole('button', { name: 'find a match' })).toBeNull();
    await expect(canvas.queryByText(/^enter/)).toBeNull();
  },
};
export const OnAPhone: Story = {
  globals: ON_A_PHONE,
  beforeEach: () => deviceWith(PHONE),
  decorators: lobby(),
  play: async ({ canvas }) => {
    await canvas.findByText(/too small to play/);
    await expect(canvas.queryByRole('button', { name: 'find a match' })).toBeNull();
  },
};
