import {
  DEFAULT_HANDLING,
  GAME_RULES_VERSION,
  type GameSettings,
  type MatchState,
  type PlayerInput,
  type SeatedInput,
  VERSUS_SETTINGS,
  advanceMatch,
  createMatch,
  hashMatch,
  latestState,
  stepMatch,
} from '@blubbio/game';
import { describe, expect, it } from 'vitest';
import { INPUT_GRACE_MS, MATCH_TICK_MS, type MatchStart, inputGrace } from './match';
import {
  type MatchClient,
  createMatchClient,
  playInput,
  receiveAck,
  receiveInput,
  receiveTick,
} from './match-client';
import {
  type Referee,
  acceptInput,
  createReferee,
  refereeResult,
  refereeSnapshot,
  settleReferee,
} from './match-referee';

// Random play on these clears and sends garbage often, and a match lasts 10 to 30 seconds.
const BUSY: GameSettings = {
  ...VERSUS_SETTINGS,
  prefillRows: 2,
  rules: { ...VERSUS_SETTINGS.rules, colors: 3 },
};

function matchStart(seed: number): MatchStart {
  return {
    rulesVersion: GAME_RULES_VERSION,
    settings: BUSY,
    seed,
    playerIds: ['a', 'b'],
    handlings: [DEFAULT_HANDLING, { aimSpeed: 90, toggleAimSpeed: 20 }],
    startsAt: 0,
  };
}

function seeded(seed: number): (below: number) => number {
  let state = seed;
  return (below) => {
    state = (Math.imul(state, 1_103_515_245) + 12_345) >>> 0;
    return Math.floor((state / 2 ** 32) * below);
  };
}

function randomInputs(random: (below: number) => number, count: number): PlayerInput[] {
  const inputs: PlayerInput[] = [];
  let t = 0;
  for (let i = 0; i < count; i++) {
    t += random(250);
    const roll = random(20);
    const control = roll % 2 === 0 ? 'left' : 'right';
    if (roll < 8) inputs.push({ t, type: 'press', control });
    else if (roll < 15) inputs.push({ t, type: 'release', control });
    else if (roll < 16) inputs.push({ t, type: 'hold' });
    else inputs.push({ t, type: 'shoot' });
  }
  return inputs;
}

interface Delivery {
  at: number;
  deliver: (at: number) => void;
}

interface OnlineMatch {
  referee: Referee;
  clients: MatchClient[];
  desyncs: number;
  end: number;
}

// Two players and the server, each message delayed by its receiver's lag. Messages on one
// connection keep their order, as over TCP.
function playOnline(seed: number, lag: number[], spikes: boolean): OnlineMatch {
  const random = seeded(seed + 1);
  const start = matchStart(seed);
  let referee = createReferee(start, lag);
  const clients: MatchClient[] = [0, 1].map((seat) =>
    createMatchClient({ start, inputs: [] }, seat),
  );
  let desyncs = 0;

  const queue: Delivery[] = [];
  const lastArrival = new Map<string, number>();
  const schedule = (at: number, deliver: (at: number) => void): void => {
    const index = queue.findIndex((queued) => queued.at > at);
    queue.splice(index === -1 ? queue.length : index, 0, { at, deliver });
  };
  const send = (
    connection: string,
    seat: number,
    at: number,
    deliver: (at: number) => void,
  ): void => {
    const spike = spikes && random(20) === 0 ? random(700) : 0;
    const arrival = Math.max(
      lastArrival.get(connection) ?? 0,
      at + (lag[seat] ?? 0) + random(40) + spike,
    );
    lastArrival.set(connection, arrival);
    schedule(arrival, deliver);
  };
  const update = (seat: number, change: (client: MatchClient) => MatchClient): void => {
    const client = clients[seat];
    if (client) clients[seat] = change(client);
  };

  const receive = (seat: number, input: PlayerInput, now: number): void => {
    const accepted = acceptInput(referee, seat, input, now);
    if (accepted) referee = accepted.referee;
    const t = accepted?.input.input.t ?? null;
    send(`to ${seat}`, seat, now, () => update(seat, (client) => receiveAck(client, t)));
    if (!accepted) return;
    const other = 1 - seat;
    send(`to ${other}`, other, now, () =>
      update(other, (client) => receiveInput(client, accepted.input).client),
    );
  };

  const play = seeded(seed);
  const streams = [randomInputs(play, 300), randomInputs(play, 300)];
  streams.forEach((inputs, seat) => {
    for (const input of inputs) {
      schedule(input.t, (now) =>
        update(seat, (client) => {
          const played = playInput(client, input).client;
          const sent = played.unacked.at(-1);
          if (sent) send(`from ${seat}`, seat, now, (at) => receive(seat, sent.input, at));
          return played;
        }),
      );
    }
  });

  const end = Math.max(...streams.map((inputs) => inputs.at(-1)?.t ?? 0)) + 3000;
  const tick = (now: number): void => {
    const settled = settleReferee(referee, now);
    referee = settled.referee;
    for (const seat of [0, 1]) {
      send(`to ${seat}`, seat, now, () =>
        update(seat, (client) => {
          const ticked = receiveTick(client, settled.tick);
          if (ticked.desynced) desyncs++;
          return ticked.client;
        }),
      );
    }
    if (now < end) schedule(now + MATCH_TICK_MS, tick);
  };
  schedule(MATCH_TICK_MS, tick);

  for (let next = queue.shift(); next; next = queue.shift()) next.deliver(next.at);
  return { referee, clients, desyncs, end };
}

function playedInOrder(start: MatchStart, inputs: SeatedInput[], t: number): MatchState {
  const match = createMatch(start.settings, start.handlings, start.seed);
  return advanceMatch(
    inputs.reduce((state, input) => stepMatch(state, input).state, match),
    t,
  ).state;
}

describe('input grace', () => {
  it('follows how late most inputs arrive, plus a margin', () => {
    expect(inputGrace([...Array.from({ length: 9 }, () => 120), 400])).toBe(170);
    expect(inputGrace(Array.from({ length: 10 }, () => 400))).toBe(450);
  });

  it('stays within its bounds', () => {
    expect(inputGrace([5])).toBe(INPUT_GRACE_MS.min);
    expect(inputGrace([900])).toBe(INPUT_GRACE_MS.max);
    expect(inputGrace([])).toBe(INPUT_GRACE_MS.max);
  });
});

describe('the referee', () => {
  const start = matchStart(1);

  it("moves inputs older than the grace forward and keeps a player's inputs in order", () => {
    const referee = createReferee(start, [20, 20]);
    const old = acceptInput(referee, 0, { t: 1000, type: 'shoot' }, 5000);
    expect(old?.input.input.t).toBe(5000 - INPUT_GRACE_MS.min);
    const after = old && acceptInput(old.referee, 0, { t: 4800, type: 'hold' }, 5010);
    expect(after?.input.input.t).toBe(5000 - INPUT_GRACE_MS.min);
  });

  it('takes inputs from the future only as far as clocks can disagree', () => {
    const referee = createReferee(start, [20, 20]);
    expect(acceptInput(referee, 1, { t: 9000, type: 'hold' }, 5000)?.input.input.t).toBe(5100);
  });

  it('never takes an input before what it already played', () => {
    const { referee } = settleReferee(createReferee(start, [20, 20]), 5000);
    expect(referee.horizon).toBe(5000 - INPUT_GRACE_MS.min);
    // A lagging player's grace grows, but the horizon stays.
    const lagging = acceptInput(referee, 0, { t: 4000, type: 'hold' }, 5000);
    expect(lagging?.input.input.t).toBe(referee.horizon);
  });

  it('refuses unknown seats', () => {
    expect(acceptInput(createReferee(start, [20, 20]), 2, { t: 0, type: 'hold' }, 0)).toBeNull();
  });
});

describe('online play', () => {
  it.each([
    ['close players', [20, 30], false],
    ['far players', [120, 250], false],
    ['lag spikes', [40, 60], true],
  ] as const)('stays in sync between %s and the server', (_, lag, spikes) => {
    const { referee, clients, desyncs, end } = playOnline(7, [...lag], spikes);
    expect(desyncs).toBe(0);

    const { start, inputs } = refereeSnapshot(referee);
    const expected = playedInOrder(start, inputs, end);
    for (const client of clients) {
      expect(client.unacked).toHaveLength(0);
      const shown = advanceMatch(latestState(client.timeline), end).state;
      expect(hashMatch(shown)).toBe(hashMatch(expected));
    }
    expect(expected.boards.some((board) => board.stats.garbageReceived > 0)).toBe(true);
    if (spikes) expect(clients.some((client) => client.moved > 0)).toBe(true);
    expect(refereeResult(referee)).not.toBeNull();
  });
});
