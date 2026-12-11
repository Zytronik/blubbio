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
  dropUnacked,
  playInput,
  receiveAck,
  receiveInput,
  receiveTick,
  resyncClient,
} from './match-client';
import {
  type Referee,
  acceptEdit,
  acceptInput,
  createReferee,
  refereeResult,
  refereeSnapshot,
  settleReferee,
} from './match-referee';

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

function playOnline(seed: number, lag: number[], spikes: boolean): OnlineMatch {
  const random = seeded(seed + 1);
  const start = matchStart(seed);
  let referee = createReferee(start);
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
    const result = accepted
      ? { ok: true as const, t: accepted.input.input.t }
      : { ok: false as const };
    send(`to ${seat}`, seat, now, () => update(seat, (client) => receiveAck(client, result)));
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
  const match = createMatch(start);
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

  it('moves inputs older than the grace forward, the widest until the first input', () => {
    const old = acceptInput(createReferee(start), 0, { t: 1000, type: 'shoot' }, 5000);
    expect(old?.input.input.t).toBe(5000 - INPUT_GRACE_MS.max);
  });

  it("narrows a player's grace to their lag and keeps their inputs in order", () => {
    const first = acceptInput(createReferee(start), 0, { t: 4980, type: 'shoot' }, 5000);
    expect(first?.input.input.t).toBe(4980);
    const old = first && acceptInput(first.referee, 0, { t: 3000, type: 'hold' }, 6000);
    expect(old?.input.input.t).toBe(6000 - INPUT_GRACE_MS.min);
    const earlier = old && acceptInput(old.referee, 0, { t: 5800, type: 'hold' }, 6010);
    expect(earlier?.input.input.t).toBe(6000 - INPUT_GRACE_MS.min);
  });

  it("puts an admin's edit at the server's time, after the seat's last input", () => {
    const first = acceptInput(createReferee(start), 0, { t: 4980, type: 'shoot' }, 5000);
    const edit = { kind: 'combo', value: 3 } as const;
    expect(first && acceptEdit(first.referee, 0, edit, 4000.7)?.input).toEqual({
      seat: 0,
      input: { t: 4980, type: 'edit', edit },
    });
    expect(acceptEdit(createReferee(start), 1, edit, 6000.4)?.input.input.t).toBe(6000);
    expect(acceptEdit(createReferee(start), 5, edit, 6000)).toBeNull();
  });

  it('takes inputs from the future only as far as clocks can disagree', () => {
    const referee = createReferee(start);
    expect(acceptInput(referee, 1, { t: 9000, type: 'hold' }, 5000)?.input.input.t).toBe(5100);
  });

  it('plays only inputs older than the widest grace', () => {
    const accepted = acceptInput(createReferee(start), 0, { t: 4000, type: 'hold' }, 4500);
    const { referee, tick } = settleReferee(accepted?.referee ?? createReferee(start), 5000);
    expect(tick.t).toBe(5000 - INPUT_GRACE_MS.max);
    expect(referee.settled).toHaveLength(1);
    expect(tick.graces).toEqual([INPUT_GRACE_MS.max, INPUT_GRACE_MS.max]);
  });

  it('refuses unknown seats', () => {
    expect(acceptInput(createReferee(start), 2, { t: 0, type: 'hold' }, 0)).toBeNull();
  });
});

describe('online play', () => {
  it.each([
    ['close players', [20, 30], false],
    ['far players', [120, 250], false],
    ['lag spikes', [40, 60], true],
  ] as const)('stays in sync between %s and the server', (_, lag, spikes) => {
    const { referee, clients, desyncs, end } = playOnline(8, [...lag], spikes);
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

describe('resyncing', () => {
  const start = matchStart(3);
  const shot: PlayerInput = { t: 500, type: 'shoot' };
  const played = playInput(createMatchClient({ start, inputs: [] }, 0), shot).client;

  it('takes inputs sent on a lost connection from the snapshot', () => {
    const dropped = dropUnacked(played);
    expect(dropped.unacked).toHaveLength(0);
    expect(dropped.timeline.inputs).toHaveLength(0);
    const synced = resyncClient(dropped, { start, inputs: [{ seat: 0, input: shot }] });
    expect(hashMatch(latestState(synced.timeline))).toBe(hashMatch(latestState(played.timeline)));
  });

  it('keeps own inputs sent after asking for the snapshot', () => {
    const synced = resyncClient(played, {
      start,
      inputs: [{ seat: 1, input: { t: 200, type: 'hold' } }],
    });
    expect(synced.timeline.inputs.map(({ seat }) => seat)).toEqual([1, 0]);
    expect(receiveAck(synced, { ok: true, t: 500 }).unacked).toHaveLength(0);
  });
});
