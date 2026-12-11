import {
  type GameEdit,
  type MatchReplay,
  type MatchResult,
  type MatchState,
  type PlayerInput,
  type SeatedInput,
  advanceMatch,
  createMatch,
  hashMatch,
  insertInOrder,
  matchResult,
  stepMatch,
} from '@blubbio/game';
import {
  CLOCK_ERROR_MS,
  GRACE_SAMPLES,
  type MatchSnapshot,
  type MatchStart,
  type MatchTick,
  inputGrace,
} from './match';
import type { Ms } from '@blubbio/game';
import type { BySeat } from './units';

export interface Referee {
  start: MatchStart;
  state: MatchState;
  horizon: number;
  settled: SeatedInput[];
  pending: SeatedInput[];
  lastT: number[];
  lateness: BySeat<Ms[]>;
}

export function createReferee(start: MatchStart): Referee {
  return {
    start,
    state: createMatch(start),
    horizon: 0,
    settled: [],
    pending: [],
    lastT: start.handlings.map(() => 0),
    lateness: start.handlings.map(() => []),
  };
}

export function refereeResult(referee: Referee): MatchResult | null {
  return matchResult(referee.state);
}

export function acceptInput(
  referee: Referee,
  seat: number,
  input: PlayerInput,
  now: number,
): { referee: Referee; input: SeatedInput } | null {
  const lateness = referee.lateness[seat];
  const lastT = referee.lastT[seat];
  if (lateness === undefined || lastT === undefined || refereeResult(referee) !== null) {
    return null;
  }
  const allowed = Math.min(Math.max(input.t, now - inputGrace(lateness)), now + CLOCK_ERROR_MS);
  const t = Math.max(lastT, referee.horizon, allowed);
  const seated = { seat, input: { ...input, t } };
  return {
    referee: {
      ...referee,
      pending: insertInOrder(referee.pending, seated),
      lastT: referee.lastT.with(seat, t),
      lateness: referee.lateness.with(seat, [...lateness, now - input.t].slice(-GRACE_SAMPLES)),
    },
    input: seated,
  };
}

export function acceptEdit(
  referee: Referee,
  seat: number,
  edit: GameEdit,
  now: number,
): { referee: Referee; input: SeatedInput } | null {
  const lastT = referee.lastT[seat];
  if (lastT === undefined || refereeResult(referee) !== null) return null;
  const t = Math.max(lastT, referee.horizon, Math.floor(now));
  const seated: SeatedInput = { seat, input: { t, type: 'edit', edit } };
  return {
    referee: {
      ...referee,
      pending: insertInOrder(referee.pending, seated),
      lastT: referee.lastT.with(seat, t),
    },
    input: seated,
  };
}

export function settleReferee(
  referee: Referee,
  now: number,
): { referee: Referee; tick: MatchTick } {
  const graces = referee.lateness.map(inputGrace);
  const horizon = Math.max(referee.horizon, now - Math.max(...graces));
  const open = referee.pending.findIndex(({ input }) => input.t >= horizon);
  const settling = open === -1 ? referee.pending : referee.pending.slice(0, open);
  const played = settling.reduce((state, input) => stepMatch(state, input).state, referee.state);
  const state = advanceMatch(played, horizon).state;
  return {
    referee: {
      ...referee,
      state,
      horizon,
      settled: [...referee.settled, ...settling],
      pending: referee.pending.slice(settling.length),
    },
    tick: { t: horizon, hash: hashMatch(state), graces },
  };
}

export function refereeSnapshot({ start, settled, pending }: Referee): MatchSnapshot {
  return { start, inputs: [...settled, ...pending] };
}

export function refereeReplay({ start, settled, state }: Referee): MatchReplay {
  return {
    rulesVersion: start.rulesVersion,
    settings: start.settings,
    handlings: start.handlings,
    seed: start.seed,
    inputs: settled,
    duration: matchResult(state)?.endedAt ?? state.t,
    rainbows: start.rainbows,
  };
}
