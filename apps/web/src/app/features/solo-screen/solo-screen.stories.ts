import type { Meta, StoryObj } from '@storybook/angular-vite';
import { LEADERBOARD } from '../../../stories/sample-data';
import { storyApp } from '../../../stories/story-app';
import { SoloScreen } from './solo-screen';

const meta: Meta<SoloScreen> = {
  title: 'Features/Solo screen',
  component: SoloScreen,
  parameters: { layout: 'fullscreen' },
  decorators: [storyApp({ api: { 'GET solo/sprint/leaderboard': LEADERBOARD } })],
  args: { mode: 'sprint', variant: 'standard', title: 'Sprint' },
};
export default meta;
type Story = StoryObj<SoloScreen>;

export const Lobby: Story = {};

export const WithAbout: Story = {
  args: { about: 'Clear the bubbles to win as fast as you can.' },
};
