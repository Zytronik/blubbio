import { inject } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect } from 'storybook/test';
import { RankedStore } from '../../core/ranked/ranked.store';
import {
  MATCH_FOUND,
  MATCH_SNAPSHOT,
  RANKED_LEADERBOARD,
  STANDING,
} from '../../../stories/sample-data';
import { ROOM } from '../../../stories/sample-rooms';
import { storyApp } from '../../../stories/story-app';
import { GALAXY_PAGE, inTheGalaxy } from '../../../stories/galaxy';
import { RankedPage } from './ranked-page';

const API = {
  'GET ranked/me': STANDING,
  'GET ranked/leaderboard': RANKED_LEADERBOARD,
};
const OVERVIEW = { queued: 3, playing: 4, waited: null };

const meta: Meta<RankedPage> = {
  title: 'Pages/Ranked/Page',
  component: RankedPage,
  parameters: GALAXY_PAGE,
  decorators: inTheGalaxy,
};
export default meta;

type Story = StoryObj<RankedPage>;

export const Lobby: Story = {
  decorators: [storyApp({ api: API, socket: { 'ranked:watch': OVERVIEW } })],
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

export const JoiningTheMatch: Story = {
  decorators: [storyApp({ api: API, events: { 'room:update': RANKED_ROOM } })],
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByRole('status', { name: 'Joining the match' }),
    ).toBeInTheDocument();
  },
};
