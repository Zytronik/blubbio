import type { Meta, StoryObj } from '@storybook/angular-vite';
import { PROFILE } from '../../../stories/sample-data';
import { storyApp } from '../../../stories/story-app';
import { PlayerName } from './player-name';

const meta: Meta<PlayerName> = {
  title: 'Components/Player name',
  component: PlayerName,
  decorators: [storyApp({ session: null, api: { 'GET profiles/Zytronik': PROFILE } })],
  args: { username: 'Zytronik', align: 'start' },
  render: (args) => ({
    props: args,
    template: `<app-player-name [username]="username" [align]="align" />`,
  }),
};
export default meta;

type Story = StoryObj<PlayerName>;

// Hover the name for the profile card.
export const Registered: Story = {};
export const Guest: Story = { args: { username: 'Guest-x7k2pq' } };
