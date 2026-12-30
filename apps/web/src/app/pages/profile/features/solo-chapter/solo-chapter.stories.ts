import type { ProfileGamesPage } from '@blubbio/shared';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, userEvent, waitFor } from 'storybook/test';
import { css } from 'styled-system/css';
import { ON_A_PHONE, ON_A_TABLET } from '../../../../../stories/galaxy';
import { SPRINT_SEASONS } from '../../../../../stories/sample-data';
import {
  FIRST_SEASON_STATS,
  HIGHSCORE_GAMES,
  NO_RUNS,
  SPRINT_GAMES,
  SPRINT_STATS,
  SURVIVAL_GAMES,
  overDays,
} from '../../../../../stories/sample-profile';
import { ApiError, PENDING, storyApp } from '../../../../../stories/story-app';
import { withToaster } from '../../../../../stories/toaster';
import { wait } from '../../../../core/time/timers';
import { SoloChapter } from './solo-chapter';

const space = css({
  p: { base: 'gutter', _wide: 'section' },
  bg: 'bg.canvas',
  color: 'fg.default',
  minH: 'screen',
});

const API = {
  'GET profiles/Zytronik/games': SPRINT_GAMES,
  'GET profiles/Zytronik/games?mode=sprint&season=1': {
    games: SPRINT_GAMES.games.slice(5, 8),
    hasMore: false,
  },
  'GET profiles/Zytronik/games?mode=highscore&season=2': HIGHSCORE_GAMES,
  'GET profiles/Zytronik/games?mode=survival&season=2': SURVIVAL_GAMES,
  'GET solo/highscore/seasons': [SPRINT_SEASONS[0]],
  'GET solo/survival/seasons': [SPRINT_SEASONS[0]],
  'GET profiles/Zytronik/stats/sprint?season=1': FIRST_SEASON_STATS,
};
const failsLater = (): Promise<never> =>
  wait(100).then(() => {
    throw new Error('Something went wrong.');
  });
const [current, first] = SPRINT_SEASONS;
const OLDER = `mode=sprint&season=2&before=${SPRINT_GAMES.games.at(-1)!.playedAt}`;
const olderSoon = (): Promise<ProfileGamesPage> => wait(500).then(() => SPRINT_GAMES);

const meta: Meta<SoloChapter> = {
  title: 'Pages/Profile/Features/Solo chapter',
  component: SoloChapter,
  decorators: withToaster,
  args: { username: 'Zytronik', mode: 'sprint', stats: SPRINT_STATS },
  render: (args) => ({
    props: { ...args, space },
    template: `
      <div data-galaxy [class]="space">
        <app-solo-chapter [username]="username" [mode]="mode" [stats]="stats" />
      </div>
    `,
  }),
};
export default meta;

type Story = StoryObj<SoloChapter>;

const pickFirstSeason: NonNullable<Story['play']> = async ({ canvas }) => {
  await userEvent.click(await canvas.findByRole('combobox', { name: 'Sprint season' }));
  await userEvent.click(canvas.getByRole('option', { name: first!.name }));
};

export const Sprint: Story = {
  decorators: [storyApp({ api: API })],
  play: async ({ canvas }) => {
    await expect(canvas.getByText('#4')).toBeInTheDocument();
    await expect(canvas.getByRole('link', { name: 'Watch the best Sprint run' })).toBeVisible();
    await expect(await canvas.findByText('Best')).toBeInTheDocument();
    await expect(canvas.getByText('3.06')).toBeInTheDocument();
    await expect(canvas.getAllByText('Perfect clears')).toHaveLength(2);
  },
};
export const Highscore: Story = {
  decorators: [storyApp({ api: API })],
  args: {
    mode: 'highscore',
    stats: {
      ...SPRINT_STATS,
      best: {
        ...SPRINT_STATS.best!,
        result: 128_400,
        stats: { ...SPRINT_STATS.best!.stats, level: 12 },
      },
      average: 84_300,
      records: overDays([25, 61_000], [20, 74_200], [12, 98_400], [2, 128_400]),
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Level').nextElementSibling).toHaveTextContent('12');
    await expect(await canvas.findAllByText('level 12')).toHaveLength(8);
    await expect(canvas.queryByRole('alert')).toBeNull();
  },
};
export const Survival: Story = {
  decorators: [storyApp({ api: API })],
  args: {
    mode: 'survival',
    stats: {
      ...SPRINT_STATS,
      best: { ...SPRINT_STATS.best!, result: 754_000, replayGameId: null },
      average: 391_000,
      records: overDays([22, 283_000], [15, 301_500], [4, 754_000]),
    },
  },
};
export const OneRun: Story = {
  decorators: [storyApp({ api: API })],
  args: { stats: { ...SPRINT_STATS, average: 31_420, records: overDays([2, 31_420]) } },
};
export const NoRuns: Story = {
  decorators: [storyApp({ api: API })],
  args: { mode: 'survival', stats: NO_RUNS },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('No runs yet.')).toBeInTheDocument();
    await expect(canvas.queryByRole('list')).toBeNull();
  },
};
export const NoRunsThisSeason: Story = {
  decorators: [storyApp({ api: API })],
  args: { stats: NO_RUNS },
};
export const AnEarlierSeason: Story = {
  decorators: [storyApp({ api: API })],
  play: async (context) => {
    await pickFirstSeason(context);
    const { canvas } = context;
    await expect(await canvas.findByText('#31')).toBeInTheDocument();
    await waitFor(() => expect(canvas.getAllByRole('listitem')).toHaveLength(3));
  },
};
export const AnotherSeasonWhileMoreLoads: Story = {
  decorators: [
    storyApp({
      api: {
        ...API,
        'GET profiles/Zytronik/games?mode=sprint&season=1': SPRINT_GAMES,
        [`GET profiles/Zytronik/games?${OLDER}`]: olderSoon,
      },
    }),
  ],
  play: async (context) => {
    const { canvas } = context;
    const more = await canvas.findByRole('button', { name: 'Show more Sprint runs' });
    await userEvent.click(more);
    await userEvent.click(more);
    await pickFirstSeason(context);
    await expect(await canvas.findByText('#31')).toBeInTheDocument();
    await wait(700);
    await expect(canvas.getAllByRole('listitem')).toHaveLength(8);
  },
};
export const LoadingASeason: Story = {
  decorators: [
    storyApp({ api: { ...API, 'GET profiles/Zytronik/stats/sprint?season=1': PENDING } }),
  ],
  play: async (context) => {
    await pickFirstSeason(context);
    const select = context.canvas.getByRole('combobox', { name: 'Sprint season' });
    await expect(select).toHaveAttribute('aria-busy', 'true');
    await expect(context.canvas.getByText('#4')).toBeInTheDocument();
  },
};
export const SeasonFailed: Story = {
  decorators: [
    storyApp({
      api: {
        ...API,
        'GET profiles/Zytronik/stats/sprint?season=1': failsLater,
      },
    }),
  ],
  play: async (context) => {
    await pickFirstSeason(context);
    const { canvas } = context;
    await expect(await canvas.findByRole('alert')).toHaveTextContent("The season didn't load");
    await expect(canvas.getByRole('combobox', { name: 'Sprint season' })).toHaveTextContent(
      current!.name,
    );
    await expect(canvas.getByText('#4')).toBeInTheDocument();
  },
};
export const SeasonsFailed: Story = {
  decorators: [
    storyApp({
      api: { ...API, 'GET solo/sprint/seasons': new ApiError(500, 'Something went wrong.') },
    }),
  ],
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('alert')).toHaveTextContent("The seasons couldn't load");
    await expect(canvas.queryByRole('combobox')).toBeNull();
  },
};
export const OnATablet: Story = {
  decorators: [storyApp({ api: API })],
  globals: ON_A_TABLET,
};
export const OnAPhone: Story = {
  decorators: [storyApp({ api: API })],
  globals: ON_A_PHONE,
};
