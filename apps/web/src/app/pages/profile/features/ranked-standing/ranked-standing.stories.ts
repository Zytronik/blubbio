import type { Meta, StoryObj } from '@storybook/angular-vite';
import {
  RETURNING_STANDING,
  STANDING,
  TOP_STANDING,
  UNRANKED_STANDING,
} from '../../../../../stories/sample-data';
import { RankedStanding } from './ranked-standing';

const meta: Meta<RankedStanding> = {
  title: 'Pages/Profile/Features/Ranked standing',
  component: RankedStanding,
};
export default meta;

type Story = StoryObj<RankedStanding>;

export const Ranked: Story = { args: { standing: STANDING } };
export const NewPlayer: Story = { args: { standing: UNRANKED_STANDING } };
export const BackFromAway: Story = { args: { standing: RETURNING_STANDING } };
export const HighestRank: Story = { args: { standing: TOP_STANDING } };
