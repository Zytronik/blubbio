import type { Meta, StoryObj } from '@storybook/angular-vite';
import { MATCH_SNAPSHOT } from '../../../stories/sample-data';
import { storyApp } from '../../../stories/story-app';
import { AdminWatchMatchPage } from './admin-watch-match-page';

const meta: Meta<AdminWatchMatchPage> = {
  title: 'Pages/Admin watch match/Page',
  component: AdminWatchMatchPage,
  parameters: { layout: 'fullscreen' },
  args: { roomId: 'K4T9QZ' },
  render: (args) => ({
    props: args,
    template: `<app-admin-watch-match-page [roomId]="roomId" />`,
  }),
};
export default meta;

type Story = StoryObj<AdminWatchMatchPage>;

// Both boards from the match so far; no new inputs come in a story.
export const Watching: Story = {
  decorators: [
    storyApp({
      session: 'admin',
      socket: {
        'clock:sync': 0,
        'watch:match': {
          ok: true,
          snapshot: MATCH_SNAPSHOT,
          usernames: ['Zytronik', 'Guest-a8b3cd'],
        },
      },
    }),
  ],
};
export const NoGame: Story = {
  decorators: [
    storyApp({
      session: 'admin',
      socket: { 'watch:match': { ok: false, error: 'No game is on in this room right now.' } },
    }),
  ],
};
export const Joining: Story = { decorators: [storyApp({ session: 'admin' })] };
