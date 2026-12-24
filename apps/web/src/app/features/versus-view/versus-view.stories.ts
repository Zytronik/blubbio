import type { LobbyMode, MatchEnd, MatchSnapshot } from '@blubbio/shared';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, userEvent, within } from 'storybook/test';
import type { FinishedRound } from '../../core/rooms/match.service';
import { MatchSession } from '../../core/rooms/match-session';
import { MatchWatch } from '../../core/rooms/match-watch';
import {
  HIGHSCORE_MODE_SETTINGS,
  MATCH_RECORD,
  MATCH_SNAPSHOT,
} from '../../../stories/sample-data';
import { expectNameBelowBoard } from '../../../stories/board-name';
import { storyApp } from '../../../stories/story-app';
import type { MatchScore } from '../../core/rooms/series-score';
import { LeaveGameDialog } from '../leave-game-dialog/leave-game-dialog';
import { UserBadge } from '../user-badge/user-badge';
import { VersusView } from './versus-view';

interface Args {
  end: MatchEnd | null;
  score: MatchScore | null;
  rounds: FinishedRound[];
  canEnd: boolean;
  snapshot: MatchSnapshot;
  watching: boolean;
  mode: LobbyMode;
  inApp: boolean;
}

const meta: Meta<Args> = {
  title: 'Features/Versus view',
  decorators: [storyApp({ session: 'user', socket: { 'clock:sync': 0 } })],
  parameters: { layout: 'fullscreen' },
  args: {
    end: null,
    score: null,
    rounds: [],
    canEnd: false,
    snapshot: MATCH_SNAPSHOT,
    watching: false,
    mode: 'standard',
    inApp: false,
  },
  render: ({ end, score, rounds, canEnd, snapshot, watching, mode, inApp }) => {
    const session = watching
      ? new MatchWatch(snapshot)
      : new MatchSession(snapshot, 0, () => undefined);
    if (end) session.stop();
    return {
      moduleMetadata: { imports: [LeaveGameDialog, UserBadge, VersusView] },
      props: {
        session,
        end,
        score,
        rounds,
        canEnd,
        mode,
        inApp,
        usernames: ['Zytronik', 'Guest-a8b3cd'],
      },
      template: `<app-versus-view [session]="session" [end]="end" [score]="score" [rounds]="rounds" [canEnd]="canEnd" [mode]="mode" [usernames]="usernames" />@if (inApp) { <app-user-badge /><app-leave-game-dialog /> }`,
    };
  },
};
export default meta;

type Story = StoryObj<Args>;

export const Playing: Story = {
  play: async ({ canvas }) => {
    for (const name of ['Zytronik', 'Guest-a8b3cd']) {
      const section = await canvas.findByRole('region', { name: `${name}'s board` });
      await expectNameBelowBoard(section, name);
    }
    await expect(canvas.queryByRole('link', { name: 'Zytronik' })).toBeNull();
  },
};
export const Countdown: Story = {
  args: { snapshot: { start: { ...MATCH_SNAPSHOT.start, startsAt: 3000 }, inputs: [] } },
};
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
export const Highscore: Story = {
  args: {
    mode: 'highscore',
    snapshot: {
      ...MATCH_SNAPSHOT,
      start: { ...MATCH_SNAPSHOT.start, settings: HIGHSCORE_MODE_SETTINGS.settings },
    },
  },
  play: async ({ canvas }) => {
    const section = await canvas.findByRole('region', { name: "Zytronik's board" });
    await expect(within(section).getByText('points')).toBeInTheDocument();
    await expectNameBelowBoard(section, 'Zytronik');
    const board = section.querySelector('canvas')?.getBoundingClientRect();
    const points = within(section).getByText('points').getBoundingClientRect();
    await expect(points.bottom).toBeLessThanOrEqual(board?.top ?? 0);
  },
};
export const Watching: Story = { args: { watching: true } };
export const WatchedToTheEnd: Story = {
  args: { watching: true, end: { winner: 1, reason: 'knockout', record: MATCH_RECORD } },
};
const WON_ROUND: MatchEnd = { winner: 0, reason: 'knockout', record: MATCH_RECORD };
const LOST_ROUND: MatchEnd = { winner: 1, reason: 'knockout', record: MATCH_RECORD };
const MATCH_ROUNDS: FinishedRound[] = [WON_ROUND, LOST_ROUND, WON_ROUND, WON_ROUND].map((end) => ({
  start: MATCH_SNAPSHOT.start,
  end,
}));

export const BetweenRounds: Story = {
  args: {
    end: WON_ROUND,
    score: { wins: [2, 1], firstTo: 3, over: false },
    rounds: MATCH_ROUNDS.slice(0, 3),
  },
};
export const LeavingBetweenRounds: Story = {
  args: { ...BetweenRounds.args, inApp: true },
  play: async ({ canvas }) => {
    await canvas.findByText('Registered');
    await expect(canvas.queryByRole('link', { name: /Notifications/ })).toBeNull();
    await userEvent.click(canvas.getByRole('button', { name: 'Leave room' }));
    await expect(await canvas.findByText("You'll forfeit the match.")).toBeInTheDocument();
  },
};
export const LeavingAfterTheMatch: Story = {
  args: {
    end: WON_ROUND,
    score: { wins: [3, 1], firstTo: 3, over: true },
    rounds: MATCH_ROUNDS,
    inApp: true,
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('link', { name: /Notifications/ })).toBeInTheDocument();
  },
};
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
export const WatchingCountdown: Story = {
  args: {
    watching: true,
    snapshot: { start: { ...MATCH_SNAPSHOT.start, startsAt: 60_000 }, inputs: [] },
  },
  play: async ({ canvasElement }) => {
    const counts = await within(canvasElement).findAllByText(/^\d+$/, {}, { timeout: 15_000 });
    await expect(counts).toHaveLength(2);
  },
};
