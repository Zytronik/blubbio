import type { MatchEnd, MatchSnapshot } from '@blubbio/shared';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, userEvent, within } from 'storybook/test';
import type { FinishedRound } from '../../core/rooms/match.service';
import { MatchSession } from '../../core/rooms/match-session';
import { MatchWatch } from '../../core/rooms/match-watch';
import { MATCH_RECORD, MATCH_SNAPSHOT } from '../../../stories/sample-data';
import { storyApp } from '../../../stories/story-app';
import type { MatchScore } from '../../core/rooms/series-score';
import { VersusView } from './versus-view';

interface Args {
  end: MatchEnd | null;
  score: MatchScore | null;
  rounds: FinishedRound[];
  canEnd: boolean;
  snapshot: MatchSnapshot;
  // An admin watching instead of playing
  watching: boolean;
}

const meta: Meta<Args> = {
  title: 'Components/Versus view',
  decorators: [storyApp({ session: 'user', socket: { 'clock:sync': 0 } })],
  parameters: { layout: 'fullscreen' },
  args: {
    end: null,
    score: null,
    rounds: [],
    canEnd: false,
    snapshot: MATCH_SNAPSHOT,
    watching: false,
  },
  render: ({ end, score, rounds, canEnd, snapshot, watching }) => {
    const session = watching
      ? new MatchWatch(snapshot)
      : new MatchSession(snapshot, 0, () => undefined);
    if (end) session.stop();
    return {
      moduleMetadata: { imports: [VersusView] },
      props: { session, end, score, rounds, canEnd, usernames: ['Zytronik', 'Guest-a8b3cd'] },
      template: `<app-versus-view [session]="session" [end]="end" [score]="score" [rounds]="rounds" [canEnd]="canEnd" [usernames]="usernames" />`,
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
const WON_ROUND: MatchEnd = { winner: 0, reason: 'knockout', record: MATCH_RECORD };
const LOST_ROUND: MatchEnd = { winner: 1, reason: 'knockout', record: MATCH_RECORD };
// A first-to-3 match won 3–1
const MATCH_ROUNDS: FinishedRound[] = [WON_ROUND, LOST_ROUND, WON_ROUND, WON_ROUND].map((end) => ({
  start: MATCH_SNAPSHOT.start,
  end,
}));

// Round won, the match goes on: just the score until the next round.
export const BetweenRounds: Story = {
  args: {
    end: WON_ROUND,
    score: { wins: [2, 1], firstTo: 3, over: false },
    rounds: MATCH_ROUNDS.slice(0, 3),
  },
};
// The whole match at its end, every round together
export const MatchWon: Story = {
  args: { end: WON_ROUND, score: { wins: [3, 1], firstTo: 3, over: true }, rounds: MATCH_ROUNDS },
};
export const MatchRoundResults: Story = {
  args: MatchWon.args,
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('tab', { name: 'Round 2' }));
    await expect(within(canvasElement).getByRole('tab', { name: 'Round 2' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
  },
};
export const MatchEndedByHost: Story = {
  args: {
    end: { winner: null, reason: 'host', record: MATCH_RECORD },
    score: { wins: [1, 1], firstTo: 3, over: true },
    rounds: [
      ...MATCH_ROUNDS.slice(0, 2),
      { start: MATCH_SNAPSHOT.start, end: { winner: null, reason: 'host', record: MATCH_RECORD } },
    ],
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
