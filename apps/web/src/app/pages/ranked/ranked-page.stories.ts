import { inject } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, userEvent, waitFor } from 'storybook/test';
import { RankedStore } from '../../core/ranked/ranked.store';
import {
  MATCH_FOUND,
  MATCH_RECORD,
  MATCH_SNAPSHOT,
  PROFILE,
  RANKED_LEADERBOARD,
  STANDING,
} from '../../../stories/sample-data';
import { ROOM } from '../../../stories/sample-rooms';
import { NOT_QUEUED } from '../../../stories/ranked-queue';
import { serverSends, storyApp } from '../../../stories/story-app';
import { GALAXY_PAGE, inTheGalaxy } from '../../../stories/galaxy';
import { RankedPage } from './ranked-page';

const RANKED_ROOM = {
  ...ROOM,
  id: MATCH_FOUND.roomId,
  status: 'playing' as const,
  ranked: true,
};

const FIRST_ROUND_SOON = /first round starts/i;

const API = {
  'GET ranked/me': STANDING,
  'GET ranked/leaderboard': RANKED_LEADERBOARD,
};

const meta: Meta<RankedPage> = {
  title: 'Pages/Ranked/Page',
  component: RankedPage,
  parameters: GALAXY_PAGE,
  decorators: inTheGalaxy,
};
export default meta;

type Story = StoryObj<RankedPage>;

export const Lobby: Story = {
  decorators: [storyApp({ api: API, socket: NOT_QUEUED })],
};

export const MatchFound: Story = {
  decorators: [
    storyApp({
      api: API,
      socket: NOT_QUEUED,
      events: { 'room:update': RANKED_ROOM },
      init: () => inject(RankedStore).found.set(MATCH_FOUND),
    }),
  ],
  play: async ({ canvas }) => {
    await canvas.findByText(FIRST_ROUND_SOON);
  },
};

export const LeftBeforeTheResult: Story = {
  ...MatchFound,
  play: async ({ canvas }) => {
    await canvas.findByText(FIRST_ROUND_SOON);
    serverSends('room:update', null);
    await canvas.findByRole('button', { name: 'find a match' });
    await waitFor(() => expect(canvas.queryByText(FIRST_ROUND_SOON)).toBeNull());
  },
};

const IN_MATCH = {
  ...NOT_QUEUED,
  'match:sync': { ok: true, snapshot: MATCH_SNAPSHOT },
  'clock:sync': 0,
};

export const InAMatch: Story = {
  decorators: [storyApp({ api: API, socket: IN_MATCH, events: { 'room:update': RANKED_ROOM } })],
};

let rating = STANDING.rating;

const ratedAfterwards = (init?: () => void): ReturnType<typeof storyApp> =>
  storyApp({
    api: {
      ...API,
      'GET profiles/Zytronik': () => ({ ...PROFILE, ranked: { ...STANDING, rating } }),
    },
    socket: IN_MATCH,
    events: { 'room:update': RANKED_ROOM },
    init,
  });

export const ClosedBeforeTheResult: Story = {
  beforeEach: () => {
    rating = STANDING.rating;
  },
  decorators: [ratedAfterwards(() => inject(RankedStore).found.set(MATCH_FOUND))],
  play: async ({ canvas }) => {
    await canvas.findByRole('button', { name: /leave/i });
    serverSends('match:end', { winner: 0, reason: 'knockout', record: MATCH_RECORD });
    serverSends('room:update', { ...RANKED_ROOM, status: 'waiting' });
    await userEvent.click(await canvas.findByRole('button', { name: /back to/i }));
    const badge = (await canvas.findByRole('link', { name: 'Your profile' })).parentElement!;
    await waitFor(() => expect(badge).toHaveTextContent(String(STANDING.rating)));
    rating = 2222;
    const after = { ...STANDING, rating };
    serverSends('ranked:result', { won: true, change: 52, before: STANDING, after });
    await waitFor(() => expect(badge).toHaveTextContent('2222'));
  },
};

export const ReloadedDuringTheMatch: Story = {
  ...ClosedBeforeTheResult,
  decorators: [ratedAfterwards()],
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
