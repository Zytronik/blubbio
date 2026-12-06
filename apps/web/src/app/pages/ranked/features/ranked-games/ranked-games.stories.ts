import type { Meta, StoryObj } from '@storybook/angular-vite';
import { storyApp } from '../../../../../stories/story-app';
import { RANKED_GAMES } from '../../../../../stories/sample-data';
import { RankedGames } from './ranked-games';

const meta: Meta<RankedGames> = {
  title: 'Pages/Ranked/Features/Ranked games',
  component: RankedGames,
  decorators: [storyApp()],
};
export default meta;

type Story = StoryObj<RankedGames>;

export const Played: Story = { args: { games: RANKED_GAMES } };
export const None: Story = { args: { games: [] } };
