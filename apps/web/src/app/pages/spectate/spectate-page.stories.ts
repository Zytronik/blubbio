import type { Meta, StoryObj } from '@storybook/angular-vite';
import { LIVE_GAME } from '../../../stories/sample-data';
import { storyApp } from '../../../stories/story-app';
import { SpectatePage } from './spectate-page';

const meta: Meta<SpectatePage> = {
  title: 'Pages/Spectate',
  component: SpectatePage,
  parameters: { layout: 'fullscreen' },
  args: { playerId: 'user-2' },
  render: (args) => ({
    props: args,
    template: `<app-spectate-page [playerId]="playerId" />`,
  }),
};
export default meta;

type Story = StoryObj<SpectatePage>;

// The game so far, played again; no new inputs come in a story.
export const Watching: Story = {
  decorators: [
    storyApp({ session: 'admin', socket: { 'game:spectate': { ok: true, game: LIVE_GAME } } }),
  ],
};
export const NotPlaying: Story = {
  decorators: [
    storyApp({
      session: 'admin',
      socket: { 'game:spectate': { ok: false, error: "They aren't playing right now." } },
    }),
  ],
};
export const Joining: Story = { decorators: [storyApp({ session: 'admin' })] };
