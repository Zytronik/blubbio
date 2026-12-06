import type { Meta, StoryObj } from '@storybook/angular-vite';
import { UNRANKED_STANDING, STANDING, TOP_STANDING } from '../../../stories/sample-data';
import { RankedStanding } from './ranked-standing';

const meta: Meta<RankedStanding> = {
  title: 'Components/Ranked standing',
  component: RankedStanding,
};
export default meta;

type Story = StoryObj<RankedStanding>;

export const Ranked: Story = { args: { standing: STANDING } };
export const Unranked: Story = { args: { standing: UNRANKED_STANDING } };
export const HighestRank: Story = { args: { standing: TOP_STANDING } };
