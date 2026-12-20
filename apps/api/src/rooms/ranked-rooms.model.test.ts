import { DEFAULT_HANDLING, VERSUS_SETTINGS } from '@blubbio/game';
import type { ModeSettings, Room, RoomPlayer } from '@blubbio/shared';
import { describe, expect, it } from 'vitest';
import { MatchmakingService, type Pair } from './matchmaking.service';
import { RoomsService } from './rooms.service';

const PLAYERS = ['ann', 'ben', 'cat'] as const;
type PlayerId = (typeof PLAYERS)[number];

const DEPTH = Number(process.env['RANKED_MODEL_DEPTH'] ?? 14);
const NOW = 1_000_000;
const RECONNECT_BY = NOW + 15_000;
const SEASON: ModeSettings = {
  id: 1,
  mode: 'versus',
  seasonId: 1,
  settings: VERSUS_SETTINGS,
  since: '2026-01-01T00:00:00.000Z',
  savedBy: null,
};

type Gateway = 'asWritten' | 'racesClosed';

type Step =
  | { kind: 'joinRanked'; player: PlayerId }
  | { kind: 'ratingLoaded'; player: PlayerId }
  | { kind: 'leaveRanked'; player: PlayerId }
  | { kind: 'createRoom'; player: PlayerId }
  | { kind: 'joinRoomOf'; player: PlayerId; host: PlayerId }
  | { kind: 'leaveRoom'; player: PlayerId }
  | { kind: 'disconnect'; player: PlayerId }
  | { kind: 'reconnect'; player: PlayerId }
  | { kind: 'graceEnds'; player: PlayerId }
  | { kind: 'pairingTick' }
  | { kind: 'matchFound'; index: number; pair: string; ok: boolean }
  | { kind: 'rankedMatchEnds'; player: PlayerId };

function roomPlayer(id: PlayerId): RoomPlayer {
  return {
    id,
    username: id,
    isGuest: false,
    connected: true,
    reconnectBy: null,
    handling: DEFAULT_HANDLING,
    playing: false,
    ready: false,
  };
}

function pairKey(pair: Pair): string {
  return pair.map(({ id }) => id).join('+');
}

class World {
  readonly matchmaking = new MatchmakingService();
  readonly rooms = new RoomsService();
  readonly offline = new Set<string>();
  readonly graceTimers = new Set<PlayerId>();
  readonly loadingRating = new Set<PlayerId>();
  readonly starting: Pair[] = [];

  constructor(readonly gateway: Gateway) {}

  canStartRanked(id: string): boolean {
    return !this.offline.has(id) && this.rooms.roomFor(id) === null;
  }

  isMarked(id: PlayerId): boolean {
    const queue: unknown = Reflect.get(this.matchmaking, 'queue');
    const entry: unknown = queue instanceof Map ? queue.get(id) : undefined;
    return typeof entry === 'object' && entry !== null && Reflect.get(entry, 'startingIn') !== null;
  }

  enabled(): Step[] {
    const steps: Step[] = [{ kind: 'pairingTick' }];
    for (const player of PLAYERS) {
      if (this.offline.has(player)) {
        steps.push({ kind: 'reconnect', player });
        if (this.graceTimers.has(player)) steps.push({ kind: 'graceEnds', player });
        if (this.loadingRating.has(player)) steps.push({ kind: 'ratingLoaded', player });
        continue;
      }
      steps.push(
        { kind: 'joinRanked', player },
        { kind: 'leaveRanked', player },
        { kind: 'createRoom', player },
        { kind: 'leaveRoom', player },
        { kind: 'disconnect', player },
        { kind: 'rankedMatchEnds', player },
      );
      if (this.loadingRating.has(player)) steps.push({ kind: 'ratingLoaded', player });
      for (const host of PLAYERS) {
        if (host !== player && this.rooms.roomFor(host)) {
          steps.push({ kind: 'joinRoomOf', player, host });
        }
      }
    }
    this.starting.forEach((players, index) => {
      const pair = pairKey(players);
      steps.push(
        { kind: 'matchFound', index, pair, ok: true },
        { kind: 'matchFound', index, pair, ok: false },
      );
    });
    return steps;
  }

  apply(step: Step): void {
    switch (step.kind) {
      case 'joinRanked': {
        const room = this.rooms.roomFor(step.player);
        if ((room && !room.ranked) || room?.status === 'playing') return;
        if (room) this.leaveRoom(step.player);
        this.loadingRating.add(step.player);
        return;
      }
      case 'ratingLoaded':
        this.loadingRating.delete(step.player);
        if (this.gateway === 'racesClosed' && !this.canStartRanked(step.player)) return;
        this.matchmaking.join(roomPlayer(step.player), 1500, NOW);
        return;
      case 'leaveRanked':
        this.matchmaking.leave(step.player);
        return;
      case 'createRoom':
        this.switchRoom(step.player, () => {
          this.rooms.create(
            roomPlayer(step.player),
            { name: 'Room', maxPlayers: 8, isPrivate: false, firstTo: 3 },
            { mode: 'standard', settings: VERSUS_SETTINGS },
          );
        });
        return;
      case 'joinRoomOf': {
        const room = this.rooms.roomFor(step.host);
        if (!room) return;
        this.switchRoom(step.player, () => {
          this.rooms.join(roomPlayer(step.player), room.id);
        });
        return;
      }
      case 'leaveRoom':
        this.leaveRoom(step.player);
        return;
      case 'disconnect': {
        this.offline.add(step.player);
        const room = this.rooms.setConnected(step.player, RECONNECT_BY);
        if (room || this.matchmaking.has(step.player)) this.graceTimers.add(step.player);
        return;
      }
      case 'reconnect':
        this.offline.delete(step.player);
        this.graceTimers.delete(step.player);
        this.rooms.setConnected(step.player, null);
        return;
      case 'graceEnds':
        this.graceTimers.delete(step.player);
        this.matchmaking.leave(step.player);
        this.leaveRoom(step.player);
        return;
      case 'pairingTick':
        for (const pair of this.matchmaking.match(NOW, (id) => this.canStartRanked(id))) {
          this.starting.push(pair);
        }
        return;
      case 'matchFound': {
        const [players] = this.starting.splice(step.index, 1);
        if (!players) return;
        if (!step.ok || !players.every(({ id }) => this.canStartRanked(id))) {
          this.matchmaking.release(players);
          return;
        }
        const claimed = this.matchmaking.claim(players);
        if (claimed) this.rooms.createRanked(claimed, SEASON);
        return;
      }
      case 'rankedMatchEnds': {
        const room = this.rooms.roomFor(step.player);
        if (room?.ranked && room.status === 'playing') this.rooms.finish(room.id);
        return;
      }
    }
  }

  fingerprint(): string {
    return JSON.stringify({
      players: PLAYERS.map((id) => [
        this.matchmaking.has(id) ? (this.isMarked(id) ? 'marked' : 'queued') : '-',
        this.offline.has(id),
        this.graceTimers.has(id),
        this.loadingRating.has(id),
        roomShape(this.rooms.roomFor(id)),
      ]),
      starting: this.starting.map(pairKey),
    });
  }

  private switchRoom(player: PlayerId, into: () => void): void {
    this.matchmaking.leave(player);
    this.leaveRoom(player);
    into();
  }

  private leaveRoom(player: PlayerId): void {
    this.rooms.leave(player);
  }
}

function roomShape(room: Room | null): string | null {
  if (!room) return null;
  const members = room.players.map(({ id }) => id).toSorted();
  return `${room.ranked ? 'ranked' : 'room'} ${room.status} ${members.join(',')}`;
}

function replay(steps: readonly Step[], gateway: Gateway): World {
  const world = new World(gateway);
  for (const step of steps) world.apply(step);
  return world;
}

const INVARIANTS: Record<string, (world: World, steps: readonly Step[]) => boolean> = {
  'a player is in one room at most, and that room lists them once': (world) =>
    PLAYERS.every((id) => {
      const room = world.rooms.roomFor(id);
      if (!room) return true;
      const listed = room.players.filter((player) => player.id === id).length;
      const elsewhere = PLAYERS.some((other) => {
        const otherRoom = world.rooms.roomFor(other);
        return (
          otherRoom !== null && otherRoom !== room && otherRoom.players.some((p) => p.id === id)
        );
      });
      return listed === 1 && !elsewhere;
    }),
  'a queued player is in no room': (world) =>
    PLAYERS.every((id) => !world.matchmaking.has(id) || world.rooms.roomFor(id) === null),
  'a queued player who went offline leaves the queue when their grace ends': (world) =>
    PLAYERS.every(
      (id) => !world.matchmaking.has(id) || !world.offline.has(id) || world.graceTimers.has(id),
    ),
  'with no match starting, any two queued players who can play are paired': (world, steps) => {
    if (world.starting.length > 0) return true;
    const ready = PLAYERS.filter((id) => world.matchmaking.has(id) && world.canStartRanked(id));
    if (ready.length < 2) return true;
    const copy = replay(steps, world.gateway);
    return copy.matchmaking.match(NOW, (id) => copy.canStartRanked(id)).length > 0;
  },
};

function describeSteps(steps: readonly Step[]): string {
  return steps
    .map((step, i) => {
      const who = 'player' in step ? ` ${step.player}` : '';
      const extra =
        step.kind === 'joinRoomOf'
          ? ` (room of ${step.host})`
          : step.kind === 'matchFound'
            ? ` ${step.pair} ${step.ok ? 'ok' : 'failed'}`
            : '';
      return `${i + 1}. ${step.kind}${who}${extra}`;
    })
    .join('\n');
}

interface Exploration {
  states: number;
  counterexamples: Map<string, readonly Step[]>;
}

function explore(gateway: Gateway): Exploration {
  const seen = new Set<string>([new World(gateway).fingerprint()]);
  const counterexamples = new Map<string, readonly Step[]>();
  let frontier: (readonly Step[])[] = [[]];
  for (let level = 0; level < DEPTH && frontier.length > 0; level++) {
    const next: (readonly Step[])[] = [];
    for (const steps of frontier) {
      for (const step of replay(steps, gateway).enabled()) {
        const extended = [...steps, step];
        const world = replay(extended, gateway);
        const fingerprint = world.fingerprint();
        if (seen.has(fingerprint)) continue;
        seen.add(fingerprint);
        const broken = Object.entries(INVARIANTS).filter(([, holds]) => !holds(world, extended));
        for (const [name] of broken) {
          if (!counterexamples.has(name)) counterexamples.set(name, extended);
        }
        if (broken.length === 0) next.push(extended);
      }
    }
    frontier = next;
  }
  return { states: seen.size, counterexamples };
}

const KNOWN_FINDINGS: Record<string, string> = {
  'a queued player is in no room': '1. joinRanked ann\n2. createRoom ann\n3. ratingLoaded ann',
  'a queued player who went offline leaves the queue when their grace ends':
    '1. joinRanked ann\n2. disconnect ann\n3. ratingLoaded ann',
};

describe('ranked matchmaking and rooms, in every order of steps', () => {
  const asWritten = explore('asWritten');
  const racesClosed = explore('racesClosed');

  it('explores the reachable states', () => {
    expect(asWritten.states).toBeGreaterThan(1000);
    expect(racesClosed.states).toBeGreaterThan(1000);
  });

  it.each(Object.keys(INVARIANTS))('%s', (name) => {
    const steps = asWritten.counterexamples.get(name);
    expect(steps ? describeSteps(steps) : null).toBe(KNOWN_FINDINGS[name] ?? null);
  });

  it.each(Object.keys(INVARIANTS))('%s, once the known races are closed', (name) => {
    const steps = racesClosed.counterexamples.get(name);
    expect(steps ? describeSteps(steps) : null).toBeNull();
  });
});
