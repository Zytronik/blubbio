import type { MatchEnd, MatchSnapshot } from '@blubbio/shared';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, within } from 'storybook/test';
import { MatchSession } from '../../core/rooms/match-session';
import { MatchWatch } from '../../core/rooms/match-watch';
import { MATCH_RECORD, MATCH_SNAPSHOT } from '../../../stories/sample-data';
import { storyApp } from '../../../stories/story-app';
import { type MatchScore, VersusView } from './versus-view';

interface Args {
  end: MatchEnd | null;
  score: MatchScore | null;
  canEnd: boolean;
  snapshot: MatchSnapshot;
  // An admin watching instead of playing
  watching: boolean;
}

const meta: Meta<Args> = {
  title: 'Components/Versus view',
  decorators: [storyApp({ session: 'user', socket: { 'clock:sync': 0 } })],
  parameters: { layout: 'fullscreen' },
  args: { end: null, score: null, canEnd: false, snapshot: MATCH_SNAPSHOT, watching: false },
  render: ({ end, score, canEnd, snapshot, watching }) => {
    const session = watching
      ? new MatchWatch(snapshot)
      : new MatchSession(snapshot, 0, () => undefined);
    if (end) session.stop();
    return {
      moduleMetadata: { imports: [VersusView] },
      props: { session, end, score, canEnd, usernames: ['Zytronik', 'Guest-a8b3cd'] },
      template: `<app-versus-view [session]="session" [end]="end" [score]="score" [canEnd]="canEnd" [usernames]="usernames" />`,
    };
  },
};
export default meta;

type Story = StoryObj<Args>;

// Plays with the default controls: arrow keys to aim, space to shoot.
export const Playing: Story = {};
export const Countdown: Story = {
  args: { snapshot: { start: { ...MATCH_SNAPSHOT.start, startsAt: 3000 }, inputs: [] } },
};
// The host, or an admin in the room, can end the game.
export const Host: Story = { args: { canEnd: true } };
export const Won: Story = {
  args: { end: { winner: 0, reason: 'knockout', record: MATCH_RECORD } },
};
export const Lost: Story = {
  args: { end: { winner: 1, reason: 'knockout', record: MATCH_RECORD } },
};
export const OpponentLeft: Story = {
  args: { end: { winner: 0, reason: 'left', record: MATCH_RECORD } },
};
export const EndedByHost: Story = {
  args: { end: { winner: null, reason: 'host', record: MATCH_RECORD } },
};
export const Watching: Story = { args: { watching: true } };
export const WatchedToTheEnd: Story = {
  args: { watching: true, end: { winner: 1, reason: 'knockout', record: MATCH_RECORD } },
};
// Round won, the match goes on: no way back to the room until it's over.
export const BetweenRounds: Story = {
  args: {
    end: { winner: 0, reason: 'knockout', record: MATCH_RECORD },
    score: { wins: [2, 1], firstTo: 3, over: false },
  },
};
export const MatchWon: Story = {
  args: {
    end: { winner: 0, reason: 'knockout', record: MATCH_RECORD },
    score: { wins: [3, 1], firstTo: 3, over: true },
  },
};
// The countdown shows on every board for those who watch.
export const WatchingCountdown: Story = {
  args: {
    watching: true,
    snapshot: { start: { ...MATCH_SNAPSHOT.start, startsAt: 3000 }, inputs: [] },
  },
  play: async ({ canvasElement }) => {
    const counts = await within(canvasElement).findAllByText(/^[1-4]$/, {}, { timeout: 5000 });
    await expect(counts).toHaveLength(2);
  },
};
