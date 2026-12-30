import type { Meta, StoryObj } from '@storybook/angular-vite';
import {
  MATCH_FOUND,
  RETURNING_STANDING,
  UNRANKED_STANDING,
  RANKED_ME,
  RANKED_RIVAL,
  TOP_STANDING,
} from '../../../../../stories/sample-data';
import { GALAXY_PAGE, ON_A_PHONE, inTheGalaxy } from '../../../../../stories/galaxy';
import { storyApp } from '../../../../../stories/story-app';
import { VsScreen } from './vs-screen';

const meta: Meta<VsScreen> = {
  title: 'Pages/Ranked/Features/VS screen',
  component: VsScreen,
  parameters: GALAXY_PAGE,
  decorators: [storyApp(), ...inTheGalaxy],
};
export default meta;

type Story = StoryObj<VsScreen>;

export const Default: Story = { args: { found: MATCH_FOUND } };
export const AgainstANewPlayer: Story = {
  args: {
    found: {
      ...MATCH_FOUND,
      players: [RANKED_ME, { ...RANKED_RIVAL, standing: UNRANKED_STANDING }],
      firstWinChance: 0.71,
    },
  },
};
export const AgainstAReturningPlayer: Story = {
  args: {
    found: {
      ...MATCH_FOUND,
      players: [RANKED_ME, { ...RANKED_RIVAL, standing: RETURNING_STANDING }],
    },
  },
};
export const TwoOfTheBest: Story = {
  args: {
    found: {
      ...MATCH_FOUND,
      players: [
        { ...RANKED_ME, standing: { ...TOP_STANDING, globalPlace: 2 } },
        { ...RANKED_RIVAL, standing: TOP_STANDING },
      ],
    },
  },
};
export const LongNames: Story = {
  args: {
    found: {
      ...MATCH_FOUND,
      players: [
        { ...RANKED_ME, username: 'WWWWWWWWWWWWWWWWWWWW' },
        { ...RANKED_RIVAL, username: 'iiiiiiiiiiiiiiiiiiii' },
      ],
    },
  },
};
export const OnAPhone: Story = { globals: ON_A_PHONE, args: { found: MATCH_FOUND } };
