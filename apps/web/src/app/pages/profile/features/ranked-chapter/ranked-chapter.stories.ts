import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect } from 'storybook/test';
import { css } from 'styled-system/css';
import type { RankedStanding, RankedStats } from '@blubbio/shared';
import { ON_A_PHONE, ON_A_TABLET } from '../../../../../stories/galaxy';
import { STANDING, TOP_STANDING, UNRANKED_STANDING } from '../../../../../stories/sample-data';
import { RANKED_GAMES, RANKED_STATS, overDays } from '../../../../../stories/sample-profile';
import { storyApp } from '../../../../../stories/story-app';
import type { Ranking } from '../../../../ui/ranking-places/ranking-places';
import { RankedChapter } from './ranked-chapter';

const space = css({
  p: { base: 'gutter', _wide: 'section' },
  bg: 'bg.canvas',
  color: 'fg.default',
  minH: 'screen',
});

function standingAt(
  standing: RankedStanding | null,
  stats: Partial<RankedStats> = {},
  country: string | null = 'CH',
): { stats: RankedStats; ranking: Ranking | null } {
  const { players, nationalPlayers } = RANKED_STATS;
  return {
    stats: { ...RANKED_STATS, ...stats, standing },
    ranking: standing && {
      globalPlace: standing.globalPlace,
      nationalPlace: country === null ? null : standing.nationalPlace,
      players,
      nationalPlayers,
      country,
    },
  };
}

const meta: Meta<RankedChapter> = {
  title: 'Pages/Profile/Features/Ranked chapter',
  component: RankedChapter,
  decorators: [storyApp({ api: { 'GET profiles/Zytronik/games?mode=ranked': RANKED_GAMES } })],
  args: { username: 'Zytronik', ...standingAt(STANDING) },
  render: (args) => ({
    props: { ...args, space },
    template: `
      <div data-galaxy [class]="space">
        <app-ranked-chapter
          [username]="username"
          [stats]="stats"
          [ranking]="ranking"
        />
      </div>
    `,
  }),
};
export default meta;

type Story = StoryObj<RankedChapter>;

export const Ranked: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText('#214')).toBeInTheDocument();
    await expect(canvas.getByText('#12')).toBeInTheDocument();
    await expect(canvas.getAllByText('Win rate')).toHaveLength(1);
    await expect(canvas.getAllByText('Highest Elo')).toHaveLength(1);
    await expect(
      canvas.getByRole('img', { name: /^Global place over time.* to #214, best #198$/ }),
    ).toBeInTheDocument();
  },
};
export const HighestRank: Story = {
  args: standingAt({ ...TOP_STANDING, globalPlace: 5, nationalPlace: 2 }),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('126 Elo to #1')).toBeInTheDocument();
    await expect(canvas.getByRole('progressbar', { name: 'On the way to #1' })).toHaveAttribute(
      'aria-valuenow',
      '41',
    );
  },
};
export const NumberOne: Story = {
  args: standingAt(TOP_STANDING, { leader: TOP_STANDING.rating }),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Highest Elo of all')).toBeInTheDocument();
  },
};
export const RankLost: Story = {
  args: standingAt({ ...UNRANKED_STANDING, wasRanked: true }, { places: [] }),
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/^Probably around/)).toBeInTheDocument();
    await expect(canvas.getByRole('img', { name: /^Elo over time/ })).toBeInTheDocument();
  },
};
export const NotRankedYet: Story = {
  args: standingAt({ ...UNRANKED_STANDING, wasRanked: false }, { places: [] }),
};
export const WithoutACountry: Story = {
  args: standingAt(STANDING, {}, null),
};
export const FirstMatch: Story = {
  args: {
    stats: {
      ...RANKED_STATS,
      ratings: overDays([2, 1662]),
      places: overDays([2, 640]),
      streak: 1,
      highest: 1662,
    },
  },
};
export const LosingStreak: Story = { args: { stats: { ...RANKED_STATS, streak: -4 } } };
export const NoMatches: Story = {
  args: standingAt(null, { ratings: [], places: [], highest: null, streak: 0 }),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('No ranked matches yet.')).toBeInTheDocument();
    await expect(canvas.queryByRole('list')).toBeNull();
  },
};
export const WithoutSavedMatches: Story = {
  args: { stats: { ...RANKED_STATS, ratings: [], places: [] } },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('img', { name: /over time/ })).toBeNull();
    await expect(canvas.queryByText('NaN')).toBeNull();
  },
};
export const OnATablet: Story = { globals: ON_A_TABLET };
export const OnAPhone: Story = { globals: ON_A_PHONE };
