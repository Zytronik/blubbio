import { inject } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, fireEvent, userEvent, waitFor, within } from 'storybook/test';
import { failsOnce, startOver } from '../../../../../stories/fails-once';
import {
  GALAXY_PAGE,
  IN_A_LOW_WINDOW,
  ON_A_PHONE,
  ON_A_TABLET,
  ON_A_TABLET_SIDEWAYS,
  inTheGalaxy,
} from '../../../../../stories/galaxy';
import { PHONE, TABLET, TABLET_WITH_A_MOUSE, deviceWith } from '../../../../../stories/play-device';
import {
  IN_THE_QUEUE,
  NOT_QUEUED,
  joinsTheQueue,
  onTheRankedPage,
} from '../../../../../stories/ranked-queue';
import {
  RANKED_BELOW_THE_LIST,
  RETURNING_STANDING,
  SESSIONS,
  STANDING,
  TOP_STANDING,
  UNRANKED_STANDING,
} from '../../../../../stories/sample-data';
import { showsEveryRun } from '../../../../../stories/solo-lobby';
import { ApiError, PENDING, serverSends, storyApp } from '../../../../../stories/story-app';
import { AuthStore } from '../../../../core/auth/auth.store';
import { hasLanded } from '../../../../core/galaxy/has-landed';
import { RankedStore } from '../../../../core/ranked/ranked.store';
import { RankedLobby } from './ranked-lobby';

const API = {
  'GET ranked/me': STANDING,
  'GET ranked/leaderboard': RANKED_BELOW_THE_LIST,
};

const SOMEONE_ELSE = {
  ...SESSIONS.user,
  user: { ...SESSIONS.user.user, id: 'user-2', username: 'Mira' },
};

function lobby(api: object = {}): ReturnType<typeof storyApp>[] {
  return [storyApp({ api: { ...API, ...api }, socket: NOT_QUEUED, init: onTheRankedPage })];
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
  decorators: [storyApp({ ...IN_THE_QUEUE, api: API, init: onTheRankedPage })],
  play: async ({ canvas }) => {
    await canvas.findByRole('timer');
    await canvas.findByText('enter leave queue');
  },
};
export const EnterJoinsTheQueue: Story = {
  decorators: [
    storyApp({
      api: API,
      socket: { ...NOT_QUEUED, 'ranked:join': joinsTheQueue },
      init: onTheRankedPage,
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
      socket: NOT_QUEUED,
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
    await canvas.findByText('Victory +52 Elo');
    await canvas.findByRole('button', { name: 'play again' });
  },
};
export const PassedByOthersSinceTheMatch: Story = {
  decorators: [
    storyApp({
      api: API,
      socket: NOT_QUEUED,
      init: () =>
        inject(RankedStore).result.set({
          won: true,
          change: 52,
          before: STANDING,
          after: { ...STANDING, rating: 2222 },
        }),
    }),
  ],
  play: async ({ canvas }) => {
    const rank = await canvas.findByRole('region', { name: 'Your rank' });
    await expect(rank).toHaveTextContent(String(STANDING.rating));
    await expect(rank).not.toHaveTextContent('2222');
  },
};
let loads = 0;

export const KeepsTheNewRatingWhenItsReloadFails: Story = {
  beforeEach: () => {
    loads = 0;
  },
  decorators: [
    storyApp({
      api: {
        ...API,
        'GET ranked/me': () => (loads++ === 0 ? STANDING : new ApiError(503, 'Back soon.')),
      },
      socket: { ...NOT_QUEUED, 'ranked:join': joinsTheQueue },
      init: onTheRankedPage,
    }),
  ],
  play: async ({ canvas }) => {
    const rank = await canvas.findByRole('region', { name: 'Your rank' });
    const after = { ...STANDING, rating: 2222 };
    serverSends('ranked:result', { won: true, change: 52, before: STANDING, after });
    const again = await canvas.findByRole('button', { name: 'play again' });
    await waitFor(() => expect(hasLanded(again)).toBe(true));
    await waitFor(() => expect(rank).toHaveTextContent('2222'));
    await userEvent.click(again);
    await canvas.findByRole('timer', {}, { timeout: 5000 });
    await expect(rank).toHaveTextContent('2222');
  },
};
export const AnotherPlayerLogsIn: Story = {
  decorators: [
    storyApp({
      api: {
        ...API,
        'GET ranked/me': UNRANKED_STANDING,
        'POST auth/register': SOMEONE_ELSE,
      },
      socket: NOT_QUEUED,
      init: async () => {
        const auth = inject(AuthStore);
        const { result } = inject(RankedStore);
        result.set({ won: true, change: 52, before: STANDING, after: STANDING });
        await auth.logout();
        await auth.register({ username: '', email: null, password: '' });
      },
    }),
  ],
  play: async ({ canvas }) => {
    await canvas.findByRole('button', { name: 'find a match' });
    await expect(canvas.queryByText(/Victory/)).toBeNull();
  },
};
export const Guest: Story = {
  decorators: [storyApp({ session: 'guest', api: API, socket: NOT_QUEUED })],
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
export const RankLoadedOnTheSecondTry: Story = {
  beforeEach: startOver,
  decorators: lobby({ 'GET ranked/me': failsOnce(STANDING) }),
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'try again' }));
    await canvas.findByRole('region', { name: 'Your rank' });
  },
};
export const TryingAgain: Story = {
  beforeEach: startOver,
  decorators: lobby({ 'GET ranked/me': failsOnce(PENDING) }),
  play: async ({ canvas }) => {
    const retry = await canvas.findByRole('button', { name: 'try again' });
    await userEvent.click(retry);
    await waitFor(() => expect(retry).toHaveAttribute('aria-busy', 'true'));
    await expect(retry).toHaveFocus();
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
  play: async (context) => {
    await showsEveryRun('Best players', 11)(context);
    const list = within(context.canvasElement).getByRole('list', { name: 'Best players' });
    const names = within(list).getAllByRole('link');
    const cut = names.filter(({ scrollWidth, clientWidth }) => scrollWidth > clientWidth + 1);
    for (const { clientWidth } of cut) await expect(clientWidth).toBeGreaterThan(120);
  },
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
export const OnATabletWithAMouse: Story = {
  globals: ON_A_TABLET,
  beforeEach: () => deviceWith(TABLET_WITH_A_MOUSE),
  decorators: lobby(),
  play: async ({ canvas }) => {
    await canvas.findByText(/need a keyboard/);
    await expect(canvas.queryByRole('button', { name: 'find a match' })).toBeNull();
    await userEvent.keyboard('a');
    await canvas.findByRole('button', { name: 'find a match' });
  },
};
export const QueuedOnAComputerSeenOnAPhone: Story = {
  globals: ON_A_PHONE,
  beforeEach: () => deviceWith(PHONE),
  decorators: [storyApp({ ...IN_THE_QUEUE, api: API, init: onTheRankedPage })],
  play: async ({ canvas }) => {
    const leave = await canvas.findByRole('button', { name: 'leave queue' });
    await waitFor(() => expect(hasLanded(leave)).toBe(true));
    await userEvent.click(leave);
    await canvas.findByText(/too small to play/);
    await expect(canvas.queryByRole('button', { name: /queue|match/ })).toBeNull();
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
