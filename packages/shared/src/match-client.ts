import {
  type GameEvent,
  type MatchState,
  type MatchTimeline,
  type PlayerInput,
  type SeatedInput,
  advanceMatch,
  createMatch,
  createTimeline,
  hashMatch,
  insertInput,
  latestState,
  removeInput,
  settleTimeline,
} from '@blubbio/game';
import type { InputResult, MatchSnapshot, MatchStart, MatchTick } from './match';

// A player's side of a match: their own inputs count at once, everyone else's are slotted into
// the past as they arrive.
export interface MatchClient {
  start: MatchStart;
  seat: number;
  timeline: MatchTimeline;
  // The latest state, advanced to the last frame shown
  head: MatchState;
  // Own inputs the server hasn't timed yet, oldest first
  unacked: SeatedInput[];
  graces: number[];
  // For tuning in playtests
  moved: number;
  deepestRewind: number;
}

export interface ClientUpdate {
  client: MatchClient;
  // One list per seat
  events: GameEvent[][];
}

export function createMatchClient({ start, inputs }: MatchSnapshot, seat: number): MatchClient {
  const timeline = inputs.reduce(
    (built, input) => insertInput(built, input).timeline,
    createTimeline(createMatch(start.settings, start.handlings, start.seed, start.rainbows)),
  );
  return {
    start,
    seat,
    timeline,
    head: latestState(timeline),
    unacked: [],
    graces: start.handlings.map(() => 0),
    moved: 0,
    deepestRewind: 0,
  };
}

// After a rollback the head is played again up to where it was. Its events were shown already.
function withTimeline(client: MatchClient, timeline: MatchTimeline): MatchClient {
  const latest = latestState(timeline);
  return {
    ...client,
    timeline,
    head: advanceMatch(latest, Math.max(latest.t, client.head.t)).state,
  };
}

export function advanceClient(client: MatchClient, t: number): ClientUpdate {
  const { state, events } = advanceMatch(client.head, Math.max(client.head.t, t));
  return { client: { ...client, head: state }, events };
}

// The input's time can't be before the head's: everything up to it is on screen.
export function playInput(client: MatchClient, input: PlayerInput): ClientUpdate {
  const seated = { seat: client.seat, input: { ...input, t: Math.max(client.head.t, input.t) } };
  const { timeline, events } = insertInput(client.timeline, seated);
  return {
    client: withTimeline({ ...client, unacked: [...client.unacked, seated] }, timeline),
    events,
  };
}

export function receiveInput(client: MatchClient, input: SeatedInput): ClientUpdate {
  const { timeline, events } = insertInput(client.timeline, input);
  const rewind = client.head.t - input.input.t;
  return {
    client: withTimeline(
      { ...client, deepestRewind: Math.max(client.deepestRewind, rewind) },
      timeline,
    ),
    events,
  };
}

export function receiveAck(client: MatchClient, result: InputResult): MatchClient {
  const [sent, ...unacked] = client.unacked;
  if (!sent) return client;
  if (result.ok && result.t === sent.input.t) return { ...client, unacked };
  const timeline = removeInput(client.timeline, sent);
  const moved = { ...client, unacked, moved: client.moved + 1 };
  if (!result.ok) return withTimeline(moved, timeline);
  const retimed = { ...sent, input: { ...sent.input, t: result.t } };
  return withTimeline(moved, insertInput(timeline, retimed).timeline);
}

// Inputs sent on a lost connection may or may not have reached the server: the next snapshot says.
export function dropUnacked(client: MatchClient): MatchClient {
  return withTimeline(
    { ...client, unacked: [] },
    client.unacked.reduce(removeInput, client.timeline),
  );
}

// The server's match, plus own inputs it hasn't answered yet: those were sent after asking for it.
export function resyncClient(client: MatchClient, snapshot: MatchSnapshot): MatchClient {
  const timeline = client.unacked.reduce(
    (built, input) => insertInput(built, input).timeline,
    createMatchClient(snapshot, client.seat).timeline,
  );
  return withTimeline(client, timeline);
}

// Returns whether this player's match differs from the server's: a desync, to fix with a snapshot.
export function receiveTick(
  client: MatchClient,
  { t, hash, graces }: MatchTick,
): { client: MatchClient; desynced: boolean } {
  // An own input older than the tick hasn't reached the server yet, or it would have been
  // acked first: the server will move it, so it waits outside until it's acked.
  const unsettled = client.unacked
    .filter(({ input }) => input.t < t)
    .reduce(removeInput, client.timeline);
  const timeline = settleTimeline(unsettled, t);
  const settled = timeline.states[0];
  return {
    client: withTimeline({ ...client, graces }, timeline),
    desynced: settled === undefined || hashMatch(settled) !== hash,
  };
}
