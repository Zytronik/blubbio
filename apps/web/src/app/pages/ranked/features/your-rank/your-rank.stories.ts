import type { RankedResult } from '@blubbio/shared';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect } from 'storybook/test';
import { css } from 'styled-system/css';
import {
  RETURNING_STANDING,
  STANDING,
  TOP_STANDING,
  UNRANKED_STANDING,
} from '../../../../../stories/sample-data';
import { YourRank } from './your-rank';

const meta: Meta<YourRank> = {
  title: 'Pages/Ranked/Features/Your rank',
  component: YourRank,
  render: (args) => ({
    props: { ...args, result: args.result ?? null, space: css({ p: 'section', bg: 'bg.canvas' }) },
    template: `
      <div data-galaxy [class]="space">
        <app-your-rank [standing]="standing" [result]="result" />
      </div>
    `,
  }),
};
export default meta;

type Story = StoryObj<YourRank>;

const after = (result: RankedResult): Story['args'] => ({
  standing: { ...STANDING, ...result.after },
  result,
});

export const Ranked: Story = {
  args: { standing: STANDING },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('1512')).toBeInTheDocument();
    await expect(canvas.getByText('55%')).toBeInTheDocument();
    await expect(canvas.queryByText(/ to /)).toBeNull();
  },
};
export const NothingPlayedYet: Story = {
  args: {
    standing: {
      ...UNRANKED_STANDING,
      played: 0,
      won: 0,
      bubblesPerSecond: null,
      attackPerMinute: null,
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByText('–')).toHaveLength(3);
  },
};
export const HighestRank: Story = {
  args: { standing: TOP_STANDING },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(String(TOP_STANDING.rating))).toBeInTheDocument();
  },
};
export const NewPlayer: Story = {
  args: { standing: UNRANKED_STANDING },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('unranked')).toBeInTheDocument();
    await expect(canvas.getByText('A few more matches give you a rank.')).toBeInTheDocument();
  },
};
export const BackFromAway: Story = {
  args: { standing: RETURNING_STANDING },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/^Probably around/)).toHaveTextContent(
      'Probably around small alpha',
    );
  },
};
export const Won: Story = {
  args: after({
    won: true,
    change: 14,
    before: { ...STANDING, rating: STANDING.rating - 14 },
    after: STANDING,
  }),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent('Victory +14 Elo');
    await expect(canvas.queryByText(/Up to/)).toBeNull();
  },
};
export const Lost: Story = {
  args: after({
    won: false,
    change: -11,
    before: { ...STANDING, rating: STANDING.rating + 11 },
    after: STANDING,
  }),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent('Defeat −11 Elo');
  },
};
export const RankUp: Story = {
  args: after({
    won: true,
    change: 52,
    before: { ...STANDING, rating: 1460, rank: 'b_minus' },
    after: STANDING,
  }),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Up to')).toHaveTextContent('Up to capital Beta');
  },
};
export const RankDown: Story = {
  args: after({
    won: false,
    change: -28,
    before: { ...STANDING, rating: 1540, rank: 'a_minus' },
    after: STANDING,
  }),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Down to')).toHaveTextContent('Down to capital Beta');
  },
};
export const FirstRank: Story = {
  args: after({ won: true, change: 90, before: UNRANKED_STANDING, after: STANDING }),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Ranked at')).toHaveTextContent('Ranked at capital Beta');
  },
};
export const StillUnranked: Story = {
  args: after({ won: true, change: 120, before: UNRANKED_STANDING, after: UNRANKED_STANDING }),
};
