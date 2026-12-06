import type { Meta, StoryObj } from '@storybook/angular-vite';
import { PROVISIONAL_STANDING, STANDING, TOP_STANDING } from '../../../stories/sample-data';
import { RankedStanding } from './ranked-standing';

const meta: Meta<RankedStanding> = {
  title: 'Components/Ranked standing',
  component: RankedStanding,
};
export default meta;

type Story = StoryObj<RankedStanding>;

export const Ranked: Story = { args: { standing: STANDING } };
export const Provisional: Story = { args: { standing: PROVISIONAL_STANDING } };
export const HighestRank: Story = { args: { standing: TOP_STANDING } };
