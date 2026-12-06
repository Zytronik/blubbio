import type { Meta, StoryObj } from '@storybook/angular-vite';
import { UNRANKED_STANDING, STANDING } from '../../../../../stories/sample-data';
import { RankedResult } from './ranked-result';

const meta: Meta<RankedResult> = {
  title: 'Pages/Ranked/Features/Ranked result',
  component: RankedResult,
};
export default meta;

type Story = StoryObj<RankedResult>;

export const Won: Story = {
  args: {
    result: {
      won: true,
      change: 14,
      before: { ...STANDING, rating: STANDING.rating - 14 },
      after: STANDING,
    },
  },
};
export const RankedUp: Story = {
  args: {
    result: {
      won: true,
      change: 31,
      before: { ...STANDING, rating: 1460, rank: 'b_minus' },
      after: STANDING,
    },
  },
};
export const Lost: Story = {
  args: {
    result: {
      won: false,
      change: -12,
      before: { ...STANDING, rating: STANDING.rating + 12 },
      after: STANDING,
    },
  },
};
export const StillUnranked: Story = {
  args: {
    result: { won: true, change: 120, before: UNRANKED_STANDING, after: UNRANKED_STANDING },
  },
};
