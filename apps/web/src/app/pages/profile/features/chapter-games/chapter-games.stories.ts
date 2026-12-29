import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, userEvent, waitFor } from 'storybook/test';
import { css, cx } from 'styled-system/css';
import { ON_A_PHONE, ON_A_TABLET } from '../../../../../stories/galaxy';
import { HIGHSCORE_GAMES, RANKED_GAMES, SPRINT_GAMES } from '../../../../../stories/sample-profile';
import { failsOnce, startOver } from '../../../../../stories/fails-once';
import { ApiError, PENDING, storyApp } from '../../../../../stories/story-app';
import { withToaster } from '../../../../../stories/toaster';
import { PLANET_COLORS } from '../../../../core/galaxy/galaxy-page';
import { ChapterGames } from './chapter-games';

const space = css({
  p: { base: 'gutter', _wide: 'section' },
  bg: 'bg.canvas',
  color: 'fg.default',
});

const GAMES = 'GET profiles/Zytronik/games';
const API = { [GAMES]: SPRINT_GAMES, [`${GAMES}?mode=ranked`]: RANKED_GAMES };
const LAST = SPRINT_GAMES.games.at(-1)!;
const NEXT = `${GAMES}?mode=sprint&season=2&before=${LAST.playedAt}`;

const SPRINT = { mode: 'sprint', season: 2, bestAt: SPRINT_GAMES.games[1]!.playedAt } as const;
const RANKED = {
  history: { mode: 'ranked', rating: 1512, ratedAt: RANKED_GAMES.games[0]!.playedAt },
} as const;

const meta: Meta<ChapterGames> = {
  title: 'Pages/Profile/Features/Chapter games',
  component: ChapterGames,
  decorators: withToaster,
  args: {
    username: 'Zytronik',
    history: SPRINT,
  },
  render: (args) => ({
    props: { ...args, space: cx(PLANET_COLORS[args.history?.mode ?? 'sprint'], space) },
    template: `
      <div data-galaxy [class]="space">
        <app-chapter-games
          [username]="username"
          [history]="history"
        />
      </div>
    `,
  }),
};
export default meta;

type Story = StoryObj<ChapterGames>;

const showMore: NonNullable<Story['play']> = async ({ canvas }) => {
  await userEvent.click(await canvas.findByRole('button', { name: 'Show more Sprint runs' }));
};

export const Runs: Story = {
  decorators: [storyApp({ api: API })],
  play: async ({ canvas }) => {
    await waitFor(() => expect(canvas.getAllByRole('listitem')).toHaveLength(8));
    await expect(canvas.getAllByText('Best')).toHaveLength(1);
  },
};
export const PointRuns: Story = {
  decorators: [storyApp({ api: { [GAMES]: HIGHSCORE_GAMES } })],
  args: { history: { ...SPRINT, mode: 'highscore' } },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('128,400')).toBeInTheDocument();
  },
};
export const Matches: Story = {
  decorators: [storyApp({ api: API })],
  args: RANKED,
  play: async ({ canvas }) => {
    await waitFor(() => expect(canvas.getAllByRole('listitem')).toHaveLength(5));
    const [last, before] = canvas.getAllByRole('listitem');
    await expect(last).toHaveTextContent(/\+18 Elo\s*1512/);
    await expect(before).toHaveTextContent(/−14 Elo\s*1494/);
    await expect(canvas.queryByRole('button', { name: /^Show more/ })).toBeNull();
  },
};
export const MoreShown: Story = {
  decorators: [storyApp({ api: API })],
  play: async (context) => {
    await showMore(context);
    await expect(context.canvas.getAllByRole('listitem')).toHaveLength(16);
  },
};
export const NextPage: Story = {
  decorators: [
    storyApp({
      api: { [GAMES]: SPRINT_GAMES, [NEXT]: { games: [{ ...LAST, id: 'older' }], hasMore: false } },
    }),
  ],
  play: async (context) => {
    const { canvas } = context;
    await showMore(context);
    await showMore(context);
    await waitFor(() => expect(canvas.getAllByRole('listitem')).toHaveLength(21));
    await expect(canvas.queryByRole('button', { name: /^Show more/ })).toBeNull();
  },
};
export const NextPageFailed: Story = {
  decorators: [
    storyApp({
      api: { [GAMES]: SPRINT_GAMES, [NEXT]: new ApiError(500, 'Something went wrong.') },
    }),
  ],
  play: async (context) => {
    const { canvas } = context;
    await showMore(context);
    await showMore(context);
    await expect(await canvas.findByRole('alert')).toHaveTextContent("The next games didn't load");
    await expect(canvas.getAllByRole('listitem')).toHaveLength(20);
    await expect(canvas.getByRole('button', { name: 'Show more Sprint runs' })).toBeEnabled();
  },
};
export const NoGames: Story = {
  decorators: [storyApp({ api: { [GAMES]: { games: [], hasMore: false } } })],
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('No games yet.')).toBeInTheDocument();
  },
};
export const Loading: Story = {
  decorators: [storyApp({ api: { [GAMES]: PENDING } })],
};
export const LoadingMatches: Story = {
  args: RANKED,
  decorators: [storyApp({ api: { [`${GAMES}?mode=ranked`]: PENDING } })],
};
export const Failed: Story = {
  decorators: [storyApp({ api: { [GAMES]: new ApiError(500, 'Something went wrong.') } })],
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('alert')).toHaveTextContent("The games didn't load");
  },
};
export const TryingAgain: Story = {
  beforeEach: startOver,
  decorators: [storyApp({ api: { [GAMES]: failsOnce(PENDING) } })],
  play: async ({ canvas }) => {
    const retry = await canvas.findByRole('button', { name: 'try again' });
    await userEvent.click(retry);
    await waitFor(() => expect(retry).toHaveAttribute('aria-busy', 'true'));
  },
};
export const OnATablet: Story = {
  decorators: [storyApp({ api: API })],
  args: RANKED,
  globals: ON_A_TABLET,
};
export const OnAPhone: Story = {
  decorators: [storyApp({ api: API })],
  args: RANKED,
  globals: ON_A_PHONE,
};
