import type { Meta, StoryObj } from '@storybook/angular-vite';
import {
  MATCH_FOUND,
  UNRANKED_STANDING,
  RANKED_ME,
  RANKED_RIVAL,
} from '../../../../../stories/sample-data';
import { VsScreen } from './vs-screen';

const meta: Meta<VsScreen> = {
  title: 'Pages/Ranked/Features/VS screen',
  component: VsScreen,
  parameters: { layout: 'fullscreen' },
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
