import { inject } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { RankedStore } from '../../core/ranked/ranked.store';
import {
  MATCH_FOUND,
  MATCH_SNAPSHOT,
  ROOM,
  UNRANKED_STANDING,
  RANKED_GAMES,
  RANKED_LEADERBOARD,
  STANDING,
} from '../../../stories/sample-data';
import { storyApp } from '../../../stories/story-app';
import { RankedPage } from './ranked-page';

const API = {
  'GET ranked/me': STANDING,
  'GET ranked/games': RANKED_GAMES,
  'GET ranked/leaderboard': RANKED_LEADERBOARD,
};
const OVERVIEW = { queued: 3, playing: 4, waited: null };

const meta: Meta<RankedPage> = {
  title: 'Pages/Ranked/Page',
  component: RankedPage,
  parameters: { layout: 'fullscreen' },
};
export default meta;

type Story = StoryObj<RankedPage>;

export const Lobby: Story = {
  decorators: [storyApp({ api: API, socket: { 'ranked:watch': OVERVIEW } })],
};

export const InTheQueue: Story = {
  decorators: [storyApp({ api: API, socket: { 'ranked:watch': { ...OVERVIEW, waited: 42_000 } } })],
};

export const NewPlayer: Story = {
  decorators: [
    storyApp({
      api: { ...API, 'GET ranked/me': UNRANKED_STANDING, 'GET ranked/games': [] },
      socket: { 'ranked:watch': OVERVIEW },
    }),
  ],
};

export const AfterAMatch: Story = {
  decorators: [
    storyApp({
      api: API,
      socket: { 'ranked:watch': OVERVIEW },
      init: () => {
        inject(RankedStore).result.set({
          won: true,
          change: 14,
          before: { ...STANDING, rating: STANDING.rating - 14 },
          after: STANDING,
        });
      },
    }),
  ],
};

export const MatchFound: Story = {
  decorators: [
    storyApp({
      api: API,
      socket: { 'ranked:watch': OVERVIEW },
      init: () => inject(RankedStore).found.set(MATCH_FOUND),
    }),
  ],
};

export const Guest: Story = {
  decorators: [
    storyApp({
      session: 'guest',
      api: { 'GET ranked/leaderboard': RANKED_LEADERBOARD },
      socket: { 'ranked:watch': OVERVIEW },
    }),
  ],
};

const RANKED_ROOM = { ...ROOM, status: 'playing' as const, ranked: true };
const IN_MATCH = {
  'ranked:watch': OVERVIEW,
  'match:sync': { ok: true, snapshot: MATCH_SNAPSHOT },
  'clock:sync': 0,
};

export const InAMatch: Story = {
  decorators: [storyApp({ api: API, socket: IN_MATCH, events: { 'room:update': RANKED_ROOM } })],
};

export const OpponentDropped: Story = {
  decorators: [
    storyApp({
      api: API,
      socket: IN_MATCH,
      events: {
        'room:update': {
          ...RANKED_ROOM,
          players: ROOM.players.map((player) =>
            player.id === 'guest-2' ? { ...player, connected: false, reconnectBy: 12_000 } : player,
          ),
        },
      },
    }),
  ],
};
