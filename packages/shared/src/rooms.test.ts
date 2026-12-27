import { DEFAULT_HANDLING, SPRINT_SETTINGS, VERSUS_SETTINGS } from '@blubbio/game';
import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  NO_PLACES,
  type Room,
  type RoomPlayer,
  type LobbyMode,
  type RoomSeries,
  type RoomSummary,
  afterLeaving,
  afterRound,
  canManageRoom,
  canStartGame,
  defaultRoomSettings,
  roomGameError,
  roomJoinable,
  roomSetting,
  roomSettingsError,
  roundSettings,
  seriesWinner,
} from './rooms';
import { SETTING_FIELDS } from './game-settings';

const a = { id: 'a', role: 'user' } as const;
const b = { id: 'b', role: 'user' } as const;

const player = (id: string, playing = true, ready = true): RoomPlayer => ({
  id,
  username: id,
  isGuest: false,
  rank: null,
  country: null,
  places: NO_PLACES,
  connected: true,
  reconnectBy: null,
  handling: DEFAULT_HANDLING,
  playing,
  ready,
});

const room = (players: RoomPlayer[]): Room => ({
  id: 'abc123',
  settings: defaultRoomSettings('a'),
  game: { mode: 'standard', settings: VERSUS_SETTINGS },
  hostId: 'a',
  players,
  status: 'waiting',
  ranked: false,
  season: null,
  series: null,
});

function knockout(winner: number | null): { winner: number | null; reason: 'knockout' } {
  return { winner, reason: 'knockout' };
}

describe('rooms', () => {
  it('lets players into a waiting room with a free place', () => {
    const summary: RoomSummary = {
      id: 'ABC123',
      name: 'Room',
      mode: 'standard',
      players: [{ username: 'a', rank: null, playing: true, host: true }],
      maxPlayers: 2,
      status: 'waiting',
    };
    expect(roomJoinable(summary)).toBe(true);
    expect(roomJoinable({ ...summary, status: 'playing' })).toBe(false);
    expect(roomJoinable({ ...summary, maxPlayers: 1 })).toBe(false);
  });

  it('accepts the default settings and keeps long names within the limit', () => {
    expect(roomSettingsError(defaultRoomSettings('Zytronik'))).toBeNull();
    expect(roomSettingsError(defaultRoomSettings('x'.repeat(40)))).toBeNull();
  });

  it('rejects empty names, sizes and rounds out of range and missing fields', () => {
    const settings = defaultRoomSettings('Zytronik');
    expect(roomSettingsError({ ...settings, name: '   ' })).not.toBeNull();
    expect(roomSettingsError({ ...settings, maxPlayers: 1 })).not.toBeNull();
    expect(roomSettingsError({ ...settings, maxPlayers: 2.5 })).not.toBeNull();
    expect(roomSettingsError({ ...settings, firstTo: 0 })).not.toBeNull();
    expect(roomSettingsError({ ...settings, firstTo: 101 })).not.toBeNull();
    expect(roomSettingsError({ ...settings, firstTo: 100 })).toBeNull();
    expect(roomSettingsError({ name: 'Room', maxPlayers: 4, isPrivate: false })).not.toBeNull();
  });

  it('starts once two players are ready, by the host, while waiting', () => {
    expect(canStartGame(room([player('a')]), a)).toBe(false);
    const full = room([player('a'), player('b')]);
    expect(canStartGame(full, a)).toBe(true);
    expect(canStartGame(full, b)).toBe(false);
    expect(canStartGame({ ...full, status: 'playing' }, a)).toBe(false);
    expect(canStartGame(room([player('a'), player('b', true, false)]), a)).toBe(false);
  });

  it('starts with watchers in the room, who need not be ready', () => {
    const watched = room([player('a'), player('b'), player('c', false, false)]);
    expect(canStartGame(watched, a)).toBe(true);
    expect(canStartGame(room([player('a'), player('b', false)]), a)).toBe(false);
  });

  it('lets admins in the room run it like the host', () => {
    const full = room([player('a'), player('b')]);
    expect(canStartGame(full, { ...b, role: 'admin' })).toBe(true);
    expect(canStartGame(full, { id: 'c', role: 'admin' })).toBe(false);
  });

  it('ends the series at the first to reach the rounds', () => {
    expect(seriesWinner([2, 1], 3)).toBeNull();
    expect(seriesWinner([3, 1], 3)).toBe(0);
  });

  describe('series', () => {
    const series: RoomSeries = { playerIds: ['a', 'b'], wins: [1, 0], round: 2 };

    it('counts a knockout and plays on until someone has won firstTo', () => {
      expect(afterRound(series, 3, knockout(1))).toEqual({
        over: false,
        series: { playerIds: ['a', 'b'], wins: [1, 1], round: 3 },
      });
      expect(afterRound({ ...series, wins: [2, 0] }, 3, knockout(0))).toEqual({
        over: true,
        series: { playerIds: ['a', 'b'], wins: [3, 0], round: 2 },
        winner: 0,
      });
    });

    it('counts a draw for no one', () => {
      expect(afterRound(series, 3, knockout(null))).toEqual({
        over: false,
        series: { ...series, round: 3 },
      });
    });

    it('ends for the other player when one leaves, and for no one when the host ends it', () => {
      expect(afterRound(series, 3, { winner: 1, reason: 'left' })).toEqual({
        over: true,
        series,
        winner: 1,
      });
      expect(afterRound(series, 3, { winner: null, reason: 'host' })).toEqual({
        over: true,
        series,
        winner: null,
      });
    });

    it('gives the series to the other player when one leaves between rounds', () => {
      expect(afterLeaving(series, 3, 'a', null)).toEqual({ over: true, series, winner: 1 });
    });

    it('counts the knockout of the round a player leaves, then the other wins', () => {
      expect(afterLeaving(series, 3, 'b', knockout(1))).toEqual({
        over: true,
        series: { playerIds: ['a', 'b'], wins: [1, 1], round: 3 },
        winner: 0,
      });
    });

    it('keeps a series the leaving round already decided', () => {
      expect(afterLeaving({ ...series, wins: [2, 0] }, 3, 'a', knockout(0))).toEqual({
        over: true,
        series: { playerIds: ['a', 'b'], wins: [3, 0], round: 2 },
        winner: 0,
      });
    });
  });
});

function roomKeys(mode: LobbyMode): string[] {
  return SETTING_FIELDS.filter((field) => roomSetting(mode, field)).map((field) => field.key);
}

describe('managing a room', () => {
  const admin = { id: 'x', role: 'admin' } as const;

  it('is for the host, and for an admin who is in the room', () => {
    const open = room([player('a'), player('b'), { ...player('x'), playing: false }]);
    expect(canManageRoom(open, a)).toBe(true);
    expect(canManageRoom(open, b)).toBe(false);
    expect(canManageRoom(open, admin)).toBe(true);
    expect(canManageRoom(room([player('a'), player('b')]), admin)).toBe(false);
  });

  it('is for nobody in a ranked room', () => {
    expect(canManageRoom({ ...room([player('a'), player('b')]), ranked: true }, a)).toBe(false);
  });
});

describe('room games', () => {
  it('play versus as set, and races without garbage', () => {
    expect(roundSettings({ mode: 'standard', settings: VERSUS_SETTINGS })).toBe(VERSUS_SETTINGS);
    const race = roundSettings({ mode: 'sprint', settings: SPRINT_SETTINGS });
    expect(race.attack.perfectClear).toBe(0);
    const rows = [...race.attack.bySize, ...race.attack.burningBySize];
    expect(rows.every((row) => row.rows + row.perCombo === 0)).toBe(true);
  });

  it('let hosts set what their mode plays, but no attack in a race', () => {
    expect(roomKeys('standard')).toContain('attack');
    expect(roomKeys('sprint')).not.toContain('attack');
    expect(roomKeys('sprint')).toContain('clearTarget');
    expect(roomKeys('standard')).not.toContain('clearTarget');
    expect(roomKeys('highscore')).not.toContain('minAngle');
  });

  it("check the settings for the room's mode", () => {
    expect(roomGameError({ mode: 'sprint', settings: SPRINT_SETTINGS })).toBeNull();
    expect(roomGameError({ mode: 'sprint', settings: VERSUS_SETTINGS })).toMatch('never ends');
    expect(roomGameError({ mode: 'chess', settings: SPRINT_SETTINGS })).toMatch('mode');
  });
});

describe('a series of any rounds', () => {
  it('ends the moment a seat reaches firstTo, with that seat as its winner', async () => {
    const rounds = fc.array(fc.constantFrom(0, 1, null), { maxLength: 40, size: 'max' });
    await fc.assert(
      fc.property(fc.integer({ min: 1, max: 10 }), rounds, (firstTo, winners) => {
        let series: RoomSeries = { playerIds: ['ann', 'ben'], wins: [0, 0], round: 1 };
        for (const winner of winners) {
          const next = afterRound(series, firstTo, { winner, reason: 'knockout' });
          if (next.over) {
            expect(next.winner).not.toBeNull();
            expect(next.series.wins[next.winner ?? -1]).toBe(firstTo);
            return;
          }
          expect(Math.max(...next.series.wins)).toBeLessThan(firstTo);
          expect(next.series.round).toBe(series.round + 1);
          series = next.series;
        }
      }),
    );
  });
});
