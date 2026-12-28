import {
  DEFAULT_SETTINGS,
  LOBBY_MODES,
  type MatchStart,
  type ModeSettings,
  type RankedMatchFound,
  type Room,
  type RoomResult,
  type RoomSettings,
  lobbyGameMode,
  roundSettings,
} from '@blubbio/shared';
import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { FriendshipsService } from '../friends/friendships.service';
import { RankedService } from '../ranked/ranked.service';
import { PresenceService } from './presence.service';
import { type Account, admin, guest, register } from '../testing/accounts';
import { call } from '../testing/http';
import { type GameSocket, useSockets } from '../testing/sockets';
import { useTestApi } from '../testing/test-api';
import { hasTestDatabase } from '../testing/test-database';

const SETTINGS: RoomSettings = { name: 'Room', maxPlayers: 4, isPrivate: false, firstTo: 2 };
const handling = DEFAULT_SETTINGS.handling;

function roomOf(result: RoomResult): Room {
  if (!result.ok) throw new Error(result.error);
  return result.room;
}

function refused(result: { ok: boolean }): void {
  expect(result.ok).toBe(false);
}

function nextRoom(
  socket: GameSocket,
  wanted: (room: Room | null) => boolean,
): Promise<Room | null> {
  return new Promise((resolve) => {
    const listener = (room: Room | null): void => {
      if (!wanted(room)) return;
      socket.off('room:update', listener);
      resolve(room);
    };
    socket.on('room:update', listener);
  });
}

describe.skipIf(!hasTestDatabase)('sockets', () => {
  const api = useTestApi();
  const connect = useSockets(() => api().url);

  interface Player {
    account: Account;
    socket: GameSocket;
  }

  async function player(name: string): Promise<Player> {
    const account = await register(api(), name);
    return { account, socket: await connect(account.token) };
  }

  async function ask(from: Player, username: string): Promise<void> {
    await call(api(), 'POST', '/friends', { token: from.account.token, body: { username } });
  }

  async function room(
    settings: Partial<RoomSettings> = {},
    names: [string, string] = ['Ann', 'Ben'],
  ): Promise<{ ann: Player; ben: Player; room: Room }> {
    const ann = await player(names[0]);
    const ben = await player(names[1]);
    const made = roomOf(
      await ann.socket.emitWithAck('room:create', {
        settings: { ...SETTINGS, ...settings },
        handling,
      }),
    );
    const joined = roomOf(await ben.socket.emitWithAck('room:join', { roomId: made.id, handling }));
    return { ann, ben, room: joined };
  }

  async function started(
    names: [string, string] = ['Ann', 'Ben'],
  ): Promise<{ ann: Player; ben: Player; room: Room }> {
    const made = await room({}, names);
    roomOf(await made.ann.socket.emitWithAck('room:ready', true));
    roomOf(await made.ben.socket.emitWithAck('room:ready', true));
    const starting = new Promise((resolve) => made.ben.socket.once('match:start', resolve));
    const playing = roomOf(await made.ann.socket.emitWithAck('room:start'));
    await starting;
    return { ...made, room: playing };
  }

  async function twoTabs(): Promise<{ ann: Player; toldInTheOther: (boolean | null)[] }> {
    const ann = await player('Ann');
    const other = await connect(ann.account.token);
    await other.emitWithAck('clock:sync');
    const toldInTheOther: (boolean | null)[] = [];
    other.on('ranked:queue', (waited) => toldInTheOther.push(waited !== null));
    return { ann, toldInTheOther };
  }

  describe('socket friends', () => {
    it('tells a player who asked them and who accepted, once each', async () => {
      const ann = await player('Ann');
      const ben = await player('Ben');
      const heard: string[] = [];
      ann.socket.on('friend:accepted', (username) => heard.push(`${username} accepted`));
      ben.socket.on('friend:requested', (username) => heard.push(`${username} asked`));
      await ask(ann, 'Ben');
      await ask(ann, 'Ben');
      await ask(ben, 'Ann');
      await Promise.all([ann, ben].map(({ socket }) => socket.emitWithAck('clock:sync')));
      expect(heard.toSorted()).toEqual(['Ann asked', 'Ben accepted']);
    });
  });

  describe('socket connection', () => {
    it('tells a player who comes back that their room is gone', async () => {
      const { socket } = await player('Ann');
      socket.disconnect();
      const told = new Promise((resolve) => socket.once('room:update', resolve));
      socket.connect();
      expect(await told).toBeNull();
    });

    it('gives a player who comes back in time their room', async () => {
      const { ann, room: made } = await room();
      ann.socket.disconnect();
      const told = new Promise((resolve) => ann.socket.once('room:update', resolve));
      ann.socket.connect();
      expect(await told).toMatchObject({ id: made.id });
    });

    it('leaves a player who dropped while their friends loaded disconnected', async () => {
      const ben = await player('Ben');
      const account = await register(api(), 'Ann');
      const presence = api().service(PresenceService);
      const friendships = api().service(FriendshipsService);
      const original = friendships.rows.bind(friendships);
      let resume!: () => void;
      const loading = vi.spyOn(friendships, 'rows').mockImplementationOnce(async (id) => {
        await new Promise<void>((resolve) => {
          resume = resolve;
        });
        return original(id);
      });
      onTestFinished(() => loading.mockRestore());
      const socket = await connect(account.token);
      await vi.waitFor(() => expect(loading).toHaveBeenCalled(), { timeout: 10_000 });
      const made = roomOf(
        await socket.emitWithAck('room:create', { settings: SETTINGS, handling }),
      );
      socket.disconnect();
      await vi.waitFor(() => expect(presence.isOnline(account.user.id)).toBe(false), {
        timeout: 10_000,
      });
      resume();
      await loading.mock.results[0]?.value;
      const seen = roomOf(await ben.socket.emitWithAck('room:join', { roomId: made.id, handling }));
      expect(seen.players.find(({ id }) => id === account.user.id)?.connected).toBe(false);
      socket.connect();
      socket.emit('room:leave');
      await socket.emitWithAck('clock:sync');
    });
  });

  describe('socket rooms:watch', () => {
    it('lists the public rooms, not private ones, and keeps the list up to date', async () => {
      const ann = await player('Ann');
      const ben = await player('Ben');
      expect(await ben.socket.emitWithAck('rooms:watch')).toEqual([]);
      const listed = new Promise((resolve) => ben.socket.once('rooms:list', resolve));
      await ann.socket.emitWithAck('room:create', { settings: SETTINGS, handling });
      expect(await listed).toEqual([
        expect.objectContaining({
          name: 'Room',
          mode: 'standard',
          players: [{ username: 'Ann', rank: null, playing: true, host: true }],
        }),
      ]);
      const cid = await player('Cid');
      await cid.socket.emitWithAck('room:create', {
        settings: { ...SETTINGS, name: 'Hidden', isPrivate: true },
        handling,
      });
      const rooms = await cid.socket.emitWithAck('rooms:watch');
      expect(rooms.map((summary) => summary.name)).toEqual(['Room']);
    });
  });

  describe('socket rooms:unwatch', () => {
    it('stops the updates', async () => {
      const ann = await player('Ann');
      const ben = await player('Ben');
      await ben.socket.emitWithAck('rooms:watch');
      ben.socket.emit('rooms:unwatch');
      let heard = false;
      ben.socket.on('rooms:list', () => {
        heard = true;
      });
      await ann.socket.emitWithAck('room:create', { settings: SETTINGS, handling });
      await ben.socket.emitWithAck('clock:sync');
      expect(heard).toBe(false);
    });
  });

  describe('socket room:create', () => {
    it('makes a room with its maker as seated host', async () => {
      const ann = await player('Ann');
      const made = roomOf(
        await ann.socket.emitWithAck('room:create', {
          settings: { ...SETTINGS, name: '  Spaced  ' },
          handling,
        }),
      );
      expect(made).toMatchObject({
        hostId: ann.account.user.id,
        status: 'waiting',
        ranked: false,
        series: null,
      });
      expect(made.settings.name).toBe('Spaced');
      expect(made.players).toEqual([
        expect.objectContaining({ id: ann.account.user.id, playing: true, ready: false }),
      ]);
    });

    it('lets guests make rooms too', async () => {
      const kim = await guest(api(), 'Kim');
      const socket = await connect(kim.accessToken);
      expect((await socket.emitWithAck('room:create', { settings: SETTINGS, handling })).ok).toBe(
        true,
      );
    });

    it('leaves the room the player was in', async () => {
      const { ann, ben } = await room();
      const second = roomOf(
        await ben.socket.emitWithAck('room:create', { settings: SETTINGS, handling }),
      );
      const hosting = await ann.socket.emitWithAck('room:settings', SETTINGS);
      expect(roomOf(hosting).players).toHaveLength(1);
      expect(second.players).toHaveLength(1);
    });

    it.each([
      ['no request', undefined],
      ['no settings', { handling }],
      ['an empty name', { settings: { ...SETTINGS, name: '  ' }, handling }],
      ['a name too long', { settings: { ...SETTINGS, name: 'x'.repeat(100) }, handling }],
      ['room for one', { settings: { ...SETTINGS, maxPlayers: 1 }, handling }],
      ['room for 9', { settings: { ...SETTINGS, maxPlayers: 9 }, handling }],
      ['first to 0', { settings: { ...SETTINGS, firstTo: 0 }, handling }],
      ['first to 101', { settings: { ...SETTINGS, firstTo: 101 }, handling }],
      ['no handling', { settings: SETTINGS }],
      ['bad handling', { settings: SETTINGS, handling: { aimSpeed: -1, toggleAimSpeed: 1 } }],
    ])('refuses %s', async (_case, request) => {
      const ann = await player('Ann');
      refused(await ann.socket.emitWithAck('room:create', request as never));
    });
  });

  describe('socket room:join', () => {
    it('seats players while seats are free, then they watch', async () => {
      const { room: joined } = await room();
      expect(joined.players.map((p) => p.playing)).toEqual([true, true]);
      const cid = await player('Cid');
      const third = roomOf(
        await cid.socket.emitWithAck('room:join', { roomId: joined.id, handling }),
      );
      expect(third.players.map((p) => p.playing)).toEqual([true, true, false]);
    });

    it('finds a room by its id in any letter case, private ones too', async () => {
      const ann = await player('Ann');
      const ben = await player('Ben');
      const made = roomOf(
        await ann.socket.emitWithAck('room:create', {
          settings: { ...SETTINGS, isPrivate: true },
          handling,
        }),
      );
      const joined = await ben.socket.emitWithAck('room:join', {
        roomId: made.id.toLowerCase(),
        handling,
      });
      expect(joined.ok).toBe(true);
    });

    it('refuses a full room, an unknown one and bad requests', async () => {
      const { room: full } = await room({ maxPlayers: 2 });
      const cid = await player('Cid');
      refused(await cid.socket.emitWithAck('room:join', { roomId: full.id, handling }));
      refused(await cid.socket.emitWithAck('room:join', { roomId: 'NOPE', handling }));
      refused(await cid.socket.emitWithAck('room:join', { roomId: 42, handling } as never));
      refused(await cid.socket.emitWithAck('room:join', { roomId: full.id } as never));
      refused(await cid.socket.emitWithAck('room:join', 'just a string' as never));
    });
  });

  describe('socket room:leave', () => {
    it('hands the room to the next player when the host leaves, and closes it when empty', async () => {
      const { ann, ben, room: made } = await room();
      const handed = nextRoom(ben.socket, (r) => r?.hostId === ben.account.user.id);
      ann.socket.emit('room:leave');
      expect((await handed)?.players.map((p) => p.username)).toEqual(['Ben']);
      ben.socket.emit('room:leave');
      await ben.socket.emitWithAck('clock:sync');
      const cid = await player('Cid');
      refused(await cid.socket.emitWithAck('room:join', { roomId: made.id, handling }));
    });

    it('is fine outside a room', async () => {
      const ann = await player('Ann');
      ann.socket.emit('room:leave');
      expect(typeof (await ann.socket.emitWithAck('clock:sync'))).toBe('number');
    });
  });

  describe('socket room:ready', () => {
    it('marks a seated player ready or not', async () => {
      const { ben } = await room();
      const ready = roomOf(await ben.socket.emitWithAck('room:ready', true));
      expect(ready.players.find((p) => p.username === 'Ben')?.ready).toBe(true);
      const unready = roomOf(await ben.socket.emitWithAck('room:ready', false));
      expect(unready.players.find((p) => p.username === 'Ben')?.ready).toBe(false);
    });

    it('refuses watchers, players outside a room, a match on and no yes or no', async () => {
      const { room: made } = await room();
      const cid = await player('Cid');
      refused(await cid.socket.emitWithAck('room:ready', true));
      await cid.socket.emitWithAck('room:join', { roomId: made.id, handling });
      refused(await cid.socket.emitWithAck('room:ready', true));
      refused(await cid.socket.emitWithAck('room:ready', 'yes' as never));
      const { ann: eve } = await started(['Eve', 'Fay']);
      refused(await eve.socket.emitWithAck('room:ready', false));
    });
  });

  describe('socket room:play', () => {
    it('takes and leaves a seat between matches', async () => {
      const { ben, room: made } = await room();
      const cid = await player('Cid');
      await cid.socket.emitWithAck('room:join', { roomId: made.id, handling });
      refused(await cid.socket.emitWithAck('room:play', true));
      roomOf(await ben.socket.emitWithAck('room:play', false));
      const seated = roomOf(await cid.socket.emitWithAck('room:play', true));
      expect(seated.players.filter((p) => p.playing).map((p) => p.username)).toEqual([
        'Ann',
        'Cid',
      ]);
    });

    it('refuses during a match, outside a room, and no yes or no', async () => {
      const lonely = await player('Dee');
      refused(await lonely.socket.emitWithAck('room:play', true));
      refused(await lonely.socket.emitWithAck('room:play', 1 as never));
      const { ben } = await started();
      refused(await ben.socket.emitWithAck('room:play', false));
    });
  });

  describe('socket room:handling', () => {
    it("changes a player's handling, and ignores bad handling", async () => {
      const { ann, ben } = await room();
      const changed = nextRoom(
        ann.socket,
        (r) => r?.players.some((p) => p.handling.aimSpeed === 90) ?? false,
      );
      ben.socket.emit('room:handling', { ...handling, aimSpeed: 90 });
      await changed;
      ben.socket.emit('room:handling', { aimSpeed: 'fast' } as never);
      const unchanged = roomOf(await ann.socket.emitWithAck('room:settings', SETTINGS));
      expect(unchanged.players.find((p) => p.username === 'Ben')?.handling.aimSpeed).toBe(90);
    });
  });

  describe('socket room:settings', () => {
    it('lets the host change them between games only', async () => {
      const { ann, ben } = await room();
      const changed = roomOf(
        await ann.socket.emitWithAck('room:settings', { ...SETTINGS, name: 'Renamed', firstTo: 5 }),
      );
      expect(changed.settings).toMatchObject({ name: 'Renamed', firstTo: 5 });
      refused(await ben.socket.emitWithAck('room:settings', SETTINGS));
      refused(await ann.socket.emitWithAck('room:settings', { ...SETTINGS, maxPlayers: 9 }));
    });

    it('never makes the room smaller than its players', async () => {
      const { ann, room: made } = await room();
      const cid = await player('Cid');
      await cid.socket.emitWithAck('room:join', { roomId: made.id, handling });
      refused(await ann.socket.emitWithAck('room:settings', { ...SETTINGS, maxPlayers: 2 }));
    });

    it('refuses during a match', async () => {
      const { ann } = await started();
      refused(await ann.socket.emitWithAck('room:settings', SETTINGS));
    });
  });

  describe('socket room:mode', () => {
    it("starts a room on ranked's settings and switches to a mode's own", async () => {
      const { ann, ben, room: made } = await room();
      expect(made.game).toMatchObject({ mode: 'standard', settings: { clearTarget: null } });
      const sprint = roomOf(await ann.socket.emitWithAck('room:mode', 'sprint'));
      expect(sprint.game).toMatchObject({ mode: 'sprint', settings: { clearTarget: 100 } });
      refused(await ben.socket.emitWithAck('room:mode', 'standard'));
      refused(await ann.socket.emitWithAck('room:mode', 'chess' as never));
    });
  });

  describe('socket room:game', () => {
    it('lets the host change any setting the mode can play, lobby-only ones too', async () => {
      const { ann, ben, room: made } = await room();
      const { settings } = made.game;
      const fewer = { ...settings, rules: { ...settings.rules, colors: 4 } };
      const changed = roomOf(
        await ann.socket.emitWithAck('room:game', { mode: 'standard', settings: fewer }),
      );
      expect(changed.game.settings.rules.colors).toBe(4);
      refused(await ben.socket.emitWithAck('room:game', made.game));
      const wider = { ...settings, rules: { ...settings.rules, minAngle: 2 } };
      refused(await ann.socket.emitWithAck('room:game', { mode: 'standard', settings: wider }));
      refused(await ann.socket.emitWithAck('room:game', { mode: 'sprint', settings }));
    });
  });

  describe('socket room:kick', () => {
    it('removes a player for good and tells them', async () => {
      const { ann, ben, room: made } = await room();
      const told = new Promise((resolve) => ben.socket.once('room:kicked', resolve));
      const after = roomOf(await ann.socket.emitWithAck('room:kick', ben.account.user.id));
      expect(await told).toBe('Room');
      expect(after.players.map((p) => p.username)).toEqual(['Ann']);
      refused(await ben.socket.emitWithAck('room:join', { roomId: made.id, handling }));
    });

    it('refuses non-hosts, yourself, players not there, during a match, and no id', async () => {
      const { ann, ben } = await room();
      refused(await ben.socket.emitWithAck('room:kick', ann.account.user.id));
      refused(await ann.socket.emitWithAck('room:kick', ann.account.user.id));
      refused(await ann.socket.emitWithAck('room:kick', 'someone-else'));
      refused(await ann.socket.emitWithAck('room:kick', 42 as never));
      const match = await started(['Eve', 'Fay']);
      refused(await match.ann.socket.emitWithAck('room:kick', match.ben.account.user.id));
    });

    it('lets an admin in the room kick too', async () => {
      const { ben, room: made } = await room();
      const boss = await admin(api());
      const socket = await connect(boss.token);
      await socket.emitWithAck('room:join', { roomId: made.id, handling });
      expect((await socket.emitWithAck('room:kick', ben.account.user.id)).ok).toBe(true);
    });
  });

  describe('socket room:host', () => {
    it('hands the room over, and then the old host is a player', async () => {
      const { ann, ben } = await room();
      const handed = roomOf(await ann.socket.emitWithAck('room:host', ben.account.user.id));
      expect(handed.hostId).toBe(ben.account.user.id);
      refused(await ann.socket.emitWithAck('room:settings', SETTINGS));
    });

    it('refuses non-hosts, players not there, and no id', async () => {
      const { ann, ben } = await room();
      refused(await ben.socket.emitWithAck('room:host', ben.account.user.id));
      refused(await ann.socket.emitWithAck('room:host', 'someone-else'));
      refused(await ann.socket.emitWithAck('room:host', null as never));
    });
  });

  describe('socket room:start', () => {
    it('starts once both seats are ready, for the host only', async () => {
      const { ann, ben } = await room();
      refused(await ann.socket.emitWithAck('room:start'));
      await ann.socket.emitWithAck('room:ready', true);
      await ben.socket.emitWithAck('room:ready', true);
      refused(await ben.socket.emitWithAck('room:start'));
      const playing = roomOf(await ann.socket.emitWithAck('room:start'));
      expect(playing.status).toBe('playing');
      refused(await ann.socket.emitWithAck('room:start'));
    });

    it.each(LOBBY_MODES)("plays a %s match on that mode's settings", async (mode) => {
      const { ann, ben } = await room();
      const current = (
        await call<ModeSettings>(api(), 'GET', `/game-settings/${lobbyGameMode(mode)}`, {
          token: ann.account.token,
        })
      ).body;
      const { game } = roomOf(await ann.socket.emitWithAck('room:mode', mode));
      expect(game).toEqual({ mode, settings: current.settings });
      await ann.socket.emitWithAck('room:ready', true);
      await ben.socket.emitWithAck('room:ready', true);
      const starting = new Promise<MatchStart>((resolve) =>
        ben.socket.once('match:start', resolve),
      );
      roomOf(await ann.socket.emitWithAck('room:start'));
      expect((await starting).settings).toEqual(roundSettings(game));
    });
  });

  describe('socket room:end', () => {
    it('ends a match for no one, for the host only', async () => {
      const { ann, ben } = await started();
      refused(await ben.socket.emitWithAck('room:end'));
      const ended = new Promise((resolve) => ben.socket.once('match:end', resolve));
      const after = roomOf(await ann.socket.emitWithAck('room:end'));
      expect(await ended).toMatchObject({ reason: 'host', winner: null });
      expect(after.status).toBe('waiting');
    });

    it('refuses outside a room', async () => {
      const ann = await player('Ann');
      refused(await ann.socket.emitWithAck('room:end'));
    });
  });

  describe('socket clock:sync', () => {
    it("answers with the server's clock, which only moves forward", async () => {
      const ann = await player('Ann');
      const first = await ann.socket.emitWithAck('clock:sync');
      const second = await ann.socket.emitWithAck('clock:sync');
      expect(second).toBeGreaterThanOrEqual(first);
    });
  });

  describe('socket match:input', () => {
    it('passes a seated player’s input to the others, and refuses everyone else', async () => {
      const { ann, ben, room: made } = await started();
      const cid = await player('Cid');
      await cid.socket.emitWithAck('room:join', { roomId: made.id, handling });
      const passed = new Promise((resolve) => ben.socket.once('match:input', resolve));
      const result = await ann.socket.emitWithAck('match:input', { t: 0, type: 'shoot' });
      expect(result.ok).toBe(true);
      expect(await passed).toMatchObject({ seat: 0 });
      refused(await cid.socket.emitWithAck('match:input', { t: 0, type: 'shoot' }));
      refused(await ann.socket.emitWithAck('match:input', { t: 0, type: 'teleport' } as never));
      const outside = await player('Dee');
      refused(await outside.socket.emitWithAck('match:input', { t: 0, type: 'shoot' }));
    });
  });

  describe('socket match:sync', () => {
    it("gives the match as it stands to the room's players, and nothing outside a match", async () => {
      const { ann } = await started();
      const synced = await ann.socket.emitWithAck('match:sync');
      expect(synced).toMatchObject({ ok: true, snapshot: expect.any(Object) });
      const dee = await player('Dee');
      refused(await dee.socket.emitWithAck('match:sync'));
    });
  });

  describe('socket solo:start', () => {
    it('ignores games with unknown settings or options their settings lack', async () => {
      const boss = await admin(api());
      const ann = await player('Ann');
      ann.socket.emit('solo:start', {
        mode: 'sprint',
        settingsId: 999_999,
        seed: 1,
        handling,
        headStart: 0,
      });
      ann.socket.emit('solo:start', {
        mode: 'sprint',
        settingsId: 1,
        seed: 1,
        handling,
        headStart: -1,
      });
      ann.socket.emit('solo:start', { mode: 'chess' } as never);
      await ann.socket.emitWithAck('clock:sync');
      expect((await call(api(), 'GET', '/admin/games', { token: boss.token })).body).toEqual([]);
    });
  });

  describe('socket solo:progress', () => {
    it('reaches the watchers of a running game, and nothing happens without one', async () => {
      const boss = await admin(api());
      const watcher = await connect(boss.token);
      const ann = await player('Ann');
      const sprint = (
        await call<{ id: number }>(api(), 'GET', '/game-settings/sprint', {
          token: ann.account.token,
        })
      ).body;
      ann.socket.emit('solo:progress', { t: 100, inputs: [] });
      ann.socket.emit('solo:start', {
        mode: 'sprint',
        settingsId: sprint.id,
        seed: 1,
        handling,
        headStart: 0,
      });
      await ann.socket.emitWithAck('clock:sync');
      expect((await watcher.emitWithAck('watch:solo', ann.account.user.id)).ok).toBe(true);
      const progress = new Promise((resolve) => watcher.once('watched:progress', resolve));
      ann.socket.emit('solo:progress', { t: 250, inputs: [{ t: 120, type: 'shoot' }] });
      expect(await progress).toEqual({ t: 250, inputs: [{ t: 120, type: 'shoot' }] });
    });
  });

  describe('socket solo:end', () => {
    it('tells the watchers the game is over', async () => {
      const boss = await admin(api());
      const watcher = await connect(boss.token);
      const ann = await player('Ann');
      const sprint = (
        await call<{ id: number }>(api(), 'GET', '/game-settings/sprint', {
          token: ann.account.token,
        })
      ).body;
      ann.socket.emit('solo:start', {
        mode: 'sprint',
        settingsId: sprint.id,
        seed: 1,
        handling,
        headStart: 0,
      });
      await ann.socket.emitWithAck('clock:sync');
      await watcher.emitWithAck('watch:solo', ann.account.user.id);
      const over = new Promise<void>((resolve) => watcher.once('watched:soloEnd', resolve));
      ann.socket.emit('solo:end');
      await over;
    });
  });

  describe('socket watch:solo', () => {
    it('lets friends and admins watch, nobody else', async () => {
      const ann = await player('Ann');
      const ben = await player('Ben');
      const cid = await player('Cid');
      await call(api(), 'POST', '/friends', {
        token: ann.account.token,
        body: { username: 'Ben' },
      });
      await call(api(), 'POST', '/friends', {
        token: ben.account.token,
        body: { username: 'Ann' },
      });
      const sprint = (
        await call<{ id: number }>(api(), 'GET', '/game-settings/sprint', {
          token: ann.account.token,
        })
      ).body;
      ann.socket.emit('solo:start', {
        mode: 'sprint',
        settingsId: sprint.id,
        seed: 1,
        handling,
        headStart: 0,
      });
      await ann.socket.emitWithAck('clock:sync');
      expect((await ben.socket.emitWithAck('watch:solo', ann.account.user.id)).ok).toBe(true);
      refused(await cid.socket.emitWithAck('watch:solo', ann.account.user.id));
      refused(await ben.socket.emitWithAck('watch:solo', 42 as never));
    });

    it("says when the player isn't playing", async () => {
      const boss = await admin(api());
      const socket = await connect(boss.token);
      const ann = await player('Ann');
      refused(await socket.emitWithAck('watch:solo', ann.account.user.id));
    });
  });

  describe('socket watch:match', () => {
    it("lets admins watch a room's match, with what they need to show it", async () => {
      const { room: made } = await started();
      const boss = await admin(api());
      const socket = await connect(boss.token);
      const watched = await socket.emitWithAck('watch:match', made.id);
      expect(watched).toMatchObject({ ok: true, usernames: ['Ann', 'Ben'] });
    });

    it('lets admins watch a ranked match too', async () => {
      const ann = await player('Ann');
      const ben = await player('Ben');
      const found = new Promise<RankedMatchFound>((resolve) =>
        ann.socket.once('ranked:found', resolve),
      );
      const firstRound = new Promise((resolve) => ann.socket.once('match:start', resolve));
      await ann.socket.emitWithAck('ranked:join', { handling });
      await ben.socket.emitWithAck('ranked:join', { handling });
      const { roomId } = await found;
      await firstRound;
      const socket = await connect((await admin(api())).token);
      expect(await socket.emitWithAck('watch:match', roomId)).toMatchObject({
        ok: true,
        usernames: expect.arrayContaining(['Ann', 'Ben']),
      });
    });

    it('refuses players, rooms without a match, and no id', async () => {
      const { room: made, ann } = await room();
      refused(await ann.socket.emitWithAck('watch:match', made.id));
      const boss = await admin(api());
      const socket = await connect(boss.token);
      refused(await socket.emitWithAck('watch:match', made.id));
      refused(await socket.emitWithAck('watch:match', 7 as never));
    });
  });

  describe('socket watch:edit', () => {
    const edit = { kind: 'garbage', rows: 2 } as const;

    it("sends an admin's edit to the player's running solo game", async () => {
      const ann = await player('Ann');
      const sprint = (
        await call<{ id: number }>(api(), 'GET', '/game-settings/sprint', {
          token: ann.account.token,
        })
      ).body;
      ann.socket.emit('solo:start', {
        mode: 'sprint',
        settingsId: sprint.id,
        seed: 1,
        handling,
        headStart: 0,
      });
      await ann.socket.emitWithAck('clock:sync');
      const received = new Promise((resolve) => ann.socket.once('solo:edit', resolve));
      const boss = await connect((await admin(api())).token);
      const target = { kind: 'solo', playerId: ann.account.user.id } as const;
      expect(await boss.emitWithAck('watch:edit', { target, edit })).toEqual({ ok: true });
      expect(await received).toEqual(edit);
    });

    it('puts an edit into a match for both players and its watchers', async () => {
      const { ann, ben, room: made } = await started();
      const boss = await connect((await admin(api())).token);
      await boss.emitWithAck('watch:match', made.id);
      const heard = [ann.socket, ben.socket].map(
        (socket) => new Promise((resolve) => socket.once('match:input', resolve)),
      );
      const watched = new Promise((resolve) => boss.once('watched:input', resolve));
      const target = { kind: 'match', roomId: made.id, seat: 1 } as const;
      expect(await boss.emitWithAck('watch:edit', { target, edit })).toEqual({ ok: true });
      const seated = { seat: 1, input: { t: expect.any(Number), type: 'edit', edit } };
      expect(await Promise.all([...heard, watched])).toEqual([seated, seated, seated]);
    });

    it('leaves an edited ranked match unrated', async () => {
      const ann = await player('Ann');
      const ben = await player('Ben');
      const found = new Promise<RankedMatchFound>((resolve) =>
        ann.socket.once('ranked:found', resolve),
      );
      const firstRound = new Promise((resolve) => ann.socket.once('match:start', resolve));
      let rated = false;
      ann.socket.on('ranked:result', () => {
        rated = true;
      });
      await ann.socket.emitWithAck('ranked:join', { handling });
      await ben.socket.emitWithAck('ranked:join', { handling });
      const { roomId } = await found;
      await firstRound;
      const boss = await connect((await admin(api())).token);
      const target = { kind: 'match', roomId, seat: 0 } as const;
      expect(await boss.emitWithAck('watch:edit', { target, edit })).toEqual({ ok: true });
      ben.socket.emit('room:leave');
      await vi.waitFor(
        async () => {
          const page = await call<{ games: unknown[] }>(api(), 'GET', '/profiles/Ann/games', {
            token: ann.account.token,
          });
          expect(page.body.games).toHaveLength(1);
        },
        { timeout: 5000 },
      );
      expect(rated).toBe(false);
    });

    it('refuses players, games that are not on, and edits it cannot read', async () => {
      const { ann, room: made } = await room();
      const solo = { kind: 'solo', playerId: ann.account.user.id } as const;
      refused(await ann.socket.emitWithAck('watch:edit', { target: solo, edit }));
      const boss = await connect((await admin(api())).token);
      refused(await boss.emitWithAck('watch:edit', { target: solo, edit }));
      const match = { kind: 'match', roomId: made.id, seat: 0 } as const;
      refused(await boss.emitWithAck('watch:edit', { target: match, edit }));
      refused(
        await boss.emitWithAck('watch:edit', { target: solo, edit: { kind: 'nope' } } as never),
      );
    });
  });

  describe('socket watch:stop', () => {
    it('stops the updates of what was watched', async () => {
      const { ann, room: made } = await started();
      const boss = await admin(api());
      const socket = await connect(boss.token);
      await socket.emitWithAck('watch:match', made.id);
      socket.emit('watch:stop');
      let heard = false;
      socket.on('watched:input', () => {
        heard = true;
      });
      await ann.socket.emitWithAck('match:input', { t: 0, type: 'shoot' });
      await socket.emitWithAck('clock:sync');
      expect(heard).toBe(false);
    });
  });

  describe('socket ranked:watch', () => {
    it('tells how many wait and play', async () => {
      const ann = await player('Ann');
      expect(await ann.socket.emitWithAck('ranked:watch')).toMatchObject({ waited: null });
    });
  });

  describe('socket ranked:unwatch', () => {
    it('stops the queue updates', async () => {
      const ann = await player('Ann');
      const ben = await player('Ben');
      await ann.socket.emitWithAck('ranked:watch');
      ann.socket.emit('ranked:unwatch');
      let heard = false;
      ann.socket.on('ranked:status', () => {
        heard = true;
      });
      await ben.socket.emitWithAck('ranked:join', { handling });
      await ann.socket.emitWithAck('clock:sync');
      expect(heard).toBe(false);
    });
  });

  describe('socket ranked:join', () => {
    it('pairs two players into a ranked room of their own', async () => {
      const ann = await player('Ann');
      const ben = await player('Ben');
      const found = new Promise((resolve) => ann.socket.once('ranked:found', resolve));
      expect(await ann.socket.emitWithAck('ranked:join', { handling })).toEqual({ ok: true });
      expect(await ben.socket.emitWithAck('ranked:join', { handling })).toEqual({ ok: true });
      expect(await found).toMatchObject({ players: [expect.anything(), expect.anything()] });
      const cid = await player('Cid');
      const listed = await cid.socket.emitWithAck('rooms:watch');
      expect(listed).toEqual([]);
    });

    it('keeps a pair queued when their match cannot start, and pairs them next time', async () => {
      const lookup = vi
        .spyOn(api().service(RankedService), 'matchFound')
        .mockRejectedValueOnce(new Error('Database down'));
      onTestFinished(() => lookup.mockRestore());
      const ann = await player('Ann');
      const ben = await player('Ben');
      const found = new Promise((resolve) => ann.socket.once('ranked:found', resolve));
      await ann.socket.emitWithAck('ranked:join', { handling });
      await ben.socket.emitWithAck('ranked:join', { handling });
      expect(await found).toMatchObject({ roomId: expect.any(String) });
      expect(lookup).toHaveBeenCalledTimes(2);
    });

    it('starts no match for a player who left the queue while it was being set up', async () => {
      const ann = await player('Ann');
      const ben = await player('Ben');
      const service = api().service(RankedService);
      const original = service.matchFound.bind(service);
      const lookup = vi.spyOn(service, 'matchFound').mockImplementationOnce(async (ids) => {
        await ben.socket.emitWithAck('clock:sync');
        ben.socket.emit('ranked:leave');
        await ben.socket.emitWithAck('clock:sync');
        return original(ids);
      });
      onTestFinished(() => lookup.mockRestore());
      let found = false;
      ann.socket.on('ranked:found', () => {
        found = true;
      });
      await ann.socket.emitWithAck('ranked:join', { handling });
      await ben.socket.emitWithAck('ranked:join', { handling });
      await vi.waitFor(() => expect(lookup).toHaveBeenCalled(), { timeout: 10_000 });
      await lookup.mock.results[0]?.value;
      await ann.socket.emitWithAck('clock:sync');
      expect(found).toBe(false);
      expect((await ann.socket.emitWithAck('ranked:watch')).waited).not.toBeNull();
      expect((await ben.socket.emitWithAck('ranked:watch')).waited).toBeNull();
      ann.socket.emit('ranked:leave');
      await ann.socket.emitWithAck('clock:sync');
    });

    it('queues nobody who made a room while their rating loaded', async () => {
      const ann = await player('Ann');
      const service = api().service(RankedService);
      const original = service.rating.bind(service);
      const lookup = vi.spyOn(service, 'rating').mockImplementationOnce(async (id) => {
        roomOf(await ann.socket.emitWithAck('room:create', { settings: SETTINGS, handling }));
        return original(id);
      });
      onTestFinished(() => lookup.mockRestore());
      refused(await ann.socket.emitWithAck('ranked:join', { handling }));
      expect((await ann.socket.emitWithAck('ranked:watch')).waited).toBeNull();
    });

    it('queues nobody who left the queue while their rating loaded', async () => {
      const ann = await player('Ann');
      const service = api().service(RankedService);
      const original = service.rating.bind(service);
      const lookup = vi.spyOn(service, 'rating').mockImplementationOnce(async (id) => {
        ann.socket.emit('ranked:leave');
        await ann.socket.emitWithAck('clock:sync');
        return original(id);
      });
      onTestFinished(() => lookup.mockRestore());
      refused(await ann.socket.emitWithAck('ranked:join', { handling }));
      expect((await ann.socket.emitWithAck('ranked:watch')).waited).toBeNull();
    });

    it('queues nobody who went offline while their rating loaded', async () => {
      const ann = await player('Ann');
      const ben = await player('Ben');
      const presence = api().service(PresenceService);
      const service = api().service(RankedService);
      const original = service.rating.bind(service);
      const lookup = vi.spyOn(service, 'rating').mockImplementationOnce(async (id) => {
        ann.socket.disconnect();
        await vi.waitFor(() => expect(presence.isOnline(ann.account.user.id)).toBe(false), {
          timeout: 10_000,
        });
        return original(id);
      });
      onTestFinished(() => lookup.mockRestore());
      ann.socket.emit('ranked:join', { handling }, () => undefined);
      await vi.waitFor(() => expect(lookup).toHaveBeenCalled(), { timeout: 10_000 });
      await lookup.mock.results[0]?.value;
      expect((await ben.socket.emitWithAck('ranked:watch')).queued).toBe(0);
    });

    it('refuses guests, bad handling, and players in a room of their own', async () => {
      const kim = await guest(api(), 'Kim');
      refused(await (await connect(kim.accessToken)).emitWithAck('ranked:join', { handling }));
      const { ann } = await room();
      refused(await ann.socket.emitWithAck('ranked:join', { handling }));
      const dee = await player('Dee');
      refused(await dee.socket.emitWithAck('ranked:join', { handling: { aimSpeed: 0 } } as never));
      refused(await dee.socket.emitWithAck('ranked:join', undefined as never));
    });
  });

  describe('socket ranked:queue', () => {
    it("tells all of a player's tabs that they joined and left the queue", async () => {
      const { ann, toldInTheOther } = await twoTabs();
      await ann.socket.emitWithAck('ranked:join', { handling });
      await vi.waitFor(() => expect(toldInTheOther).toEqual([true]));
      ann.socket.emit('ranked:leave');
      await vi.waitFor(() => expect(toldInTheOther).toEqual([true, false]));
    });

    it('tells a player who makes a room that they left the queue', async () => {
      const { ann, toldInTheOther } = await twoTabs();
      await ann.socket.emitWithAck('ranked:join', { handling });
      roomOf(await ann.socket.emitWithAck('room:create', { settings: SETTINGS, handling }));
      await vi.waitFor(() => expect(toldInTheOther).toEqual([true, false]));
    });

    it('tells a tab that connects whether its player is queued', async () => {
      const ann = await player('Ann');
      await ann.socket.emitWithAck('ranked:join', { handling });
      const told = new Promise((resolve) => ann.socket.once('ranked:queue', resolve));
      ann.socket.disconnect().connect();
      expect(await told).toEqual(expect.any(Number));
    });
  });

  describe('socket ranked:leave', () => {
    it('takes a player out of the queue', async () => {
      const ann = await player('Ann');
      await ann.socket.emitWithAck('ranked:join', { handling });
      ann.socket.emit('ranked:leave');
      const overview = await ann.socket.emitWithAck('ranked:watch');
      expect(overview.waited).toBeNull();
    });
  });
});
