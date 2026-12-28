import { type INestApplication, Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { getRepositoryToken } from '@nestjs/typeorm';
import { VERSUS_SETTINGS } from '@blubbio/game';
import {
  DEFAULT_SETTINGS,
  type MatchClientEvents,
  type MatchEnd,
  type MatchServerEvents,
  type MatchStart,
  type ModeSettings,
  type Room,
  type RankId,
  type RankedClientEvents,
  type RankedResult,
  type RankedServerEvents,
  type RankedStanding,
  type RoomClientEvents,
  type RoomResult,
  type RoomServerEvents,
  type RoomSettings,
  type RoomSummary,
  type SessionUser,
} from '@blubbio/shared';
import { EventEmitter, once } from 'node:events';
import { type Socket, io } from 'socket.io-client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TokenService } from '../auth/token.service';
import { SocketAdapter } from '../common/socket-adapter';
import { FriendshipsService } from '../friends/friendships.service';
import { GameSettingsService } from '../game-settings/game-settings.service';
import { GamesService } from '../games/games.service';
import { ProfileRecordsService } from '../games/profile-records.service';
import { RankedService } from '../ranked/ranked.service';
import { UserEntity } from '../users/user.entity';
import { MatchService } from './match.service';
import { MatchmakingService } from './matchmaking.service';
import { PresenceService } from './presence.service';
import { RoomsGateway } from './rooms.gateway';
import { RoomsService } from './rooms.service';
import { RunningGamesService } from './running-games.service';

type Client = Socket<
  RoomServerEvents & MatchServerEvents & RankedServerEvents,
  RoomClientEvents & MatchClientEvents & RankedClientEvents
>;

const ANN: SessionUser = { id: 'ann', username: 'Ann', role: 'user', country: 'CH' };
const BEN: SessionUser = { id: 'ben', username: 'Ben', role: 'user', country: 'CH' };
const PLAYERS = [ANN, BEN];

const SETTINGS: RoomSettings = { name: 'Test room', maxPlayers: 4, isPrivate: false, firstTo: 3 };

const VERSUS: ModeSettings = {
  id: 1,
  mode: 'versus',
  seasonId: 1,
  settings: VERSUS_SETTINGS,
  since: '2026-01-01T00:00:00.000Z',
  savedBy: null,
};

const recordMatch = vi.fn((..._match: Parameters<GamesService['recordMatch']>): Promise<void> =>
  Promise.resolve(),
);

const UNRANKED: RankedStanding = {
  rating: 1500,
  deviation: 350,
  unranked: true,
  rank: 'c_minus',
  rankAt: 0,
  previous: null,
  next: null,
  wasRanked: false,
  globalPlace: null,
  nationalPlace: null,
  played: 1,
  won: 0,
};
const RESULT: RankedResult = { won: true, change: 14, before: UNRANKED, after: UNRANKED };
const rankOfPlayer = vi.fn((_userId: string): Promise<RankId | null> => Promise.resolve(null));

const bestsOf = vi.fn((): ReturnType<ProfileRecordsService['bests']> =>
  Promise.resolve({
    sprint: { result: 40_000, globalPlace: 12, nationalPlace: null },
    highscore: null,
    survival: null,
  }),
);

@Module({
  providers: [
    RoomsGateway,
    RoomsService,
    RunningGamesService,
    MatchService,
    PresenceService,
    MatchmakingService,
    {
      provide: TokenService,
      useValue: {
        verifyAccessToken: (token: string): SessionUser | null =>
          PLAYERS.find((player) => player.id === token) ?? null,
      },
    },
    {
      provide: GameSettingsService,
      useValue: {
        currentFor: (): ModeSettings => VERSUS,
        known: (): ModeSettings | null => null,
      },
    },
    { provide: GamesService, useValue: { recordMatch } },
    {
      provide: FriendshipsService,
      useValue: {
        rows: (): ReturnType<FriendshipsService['rows']> =>
          Promise.resolve({ friends: [], incoming: [], outgoing: [] }),
      },
    },
    {
      provide: RankedService,
      useValue: {
        standing: async (id: string): Promise<RankedStanding> => {
          const rank = await rankOfPlayer(id);
          return rank ? { ...UNRANKED, unranked: false, rank, globalPlace: 7 } : UNRANKED;
        },
        rating: (): ReturnType<RankedService['rating']> =>
          Promise.resolve({ rating: 1500, deviation: 350, volatility: 0.06 }),
        matchFound: (): ReturnType<RankedService['matchFound']> =>
          Promise.resolve({ players: [], firstWinChance: 0.5 }),
        settle: (): ReturnType<RankedService['settle']> => Promise.resolve([RESULT, RESULT]),
      },
    },
    {
      provide: ProfileRecordsService,
      useValue: {
        bests: bestsOf,
      },
    },
    {
      provide: getRepositoryToken(UserEntity),
      useValue: { update: (): Promise<void> => Promise.resolve() },
    },
  ],
})
class TestRoomsModule {}

let app: INestApplication;
let url: string;
const clients: Client[] = [];

beforeEach(async () => {
  recordMatch.mockClear();
  app = await NestFactory.create(TestRoomsModule, { logger: false });
  app.useWebSocketAdapter(new SocketAdapter(app, []));
  await app.listen(0, '127.0.0.1');
  url = await app.getUrl();
});

afterEach(async () => {
  for (const client of clients.splice(0)) {
    client.emit('room:leave');
    client.disconnect();
  }
  await app.close();
});

function connect(token: string | null): Client {
  const client: Client = io(url, {
    auth: token === null ? {} : { token },
    transports: ['websocket'],
    forceNew: true,
  });
  clients.push(client);
  return client;
}

async function signIn(player: SessionUser): Promise<Client> {
  const client = connect(player.id);
  await new Promise<void>((resolve, reject) => {
    client.once('connect', resolve);
    client.once('connect_error', reject);
  });
  return client;
}

function nextStart(client: Client): Promise<MatchStart> {
  return new Promise((resolve) => client.once('match:start', resolve));
}

function nextEnd(client: Client): Promise<MatchEnd> {
  return new Promise((resolve) => client.once('match:end', resolve));
}

function nextRoom(client: Client, wanted: (room: Room) => boolean): Promise<Room> {
  return new Promise((resolve) => {
    const listener = (room: Room | null): void => {
      if (room === null || !wanted(room)) return;
      client.off('room:update', listener);
      resolve(room);
    };
    client.on('room:update', listener);
  });
}

function nextListing(
  client: Client,
  wanted: (rooms: RoomSummary[]) => boolean,
): Promise<RoomSummary[]> {
  return new Promise((resolve) => {
    const listener = (rooms: RoomSummary[]): void => {
      if (!wanted(rooms)) return;
      client.off('rooms:list', listener);
      resolve(rooms);
    };
    client.on('rooms:list', listener);
  });
}

function roomOf(result: RoomResult): Room {
  if (!result.ok) throw new Error(result.error);
  return result.room;
}

async function startMatch(): Promise<{ ann: Client; ben: Client; room: Room }> {
  const ann = await signIn(ANN);
  const ben = await signIn(BEN);
  const handling = DEFAULT_SETTINGS.handling;
  const room = roomOf(await ann.emitWithAck('room:create', { settings: SETTINGS, handling }));
  roomOf(await ben.emitWithAck('room:join', { roomId: room.id, handling }));
  roomOf(await ann.emitWithAck('room:ready', true));
  roomOf(await ben.emitWithAck('room:ready', true));
  const started = Promise.all([nextStart(ann), nextStart(ben)]);
  roomOf(await ann.emitWithAck('room:start'));
  await started;
  return { ann, ben, room };
}

describe('rooms gateway', () => {
  it('turns away a socket without a valid token', async () => {
    const client = connect('nobody');
    const error = await new Promise<Error>((resolve) => client.once('connect_error', resolve));
    expect(error.message).toBe('unauthorized');
  });

  it('refuses room settings it cannot use', async () => {
    const ann = await signIn(ANN);
    const result = await ann.emitWithAck('room:create', {
      settings: { ...SETTINGS, firstTo: 0 },
      handling: DEFAULT_SETTINGS.handling,
    });
    expect(result.ok).toBe(false);
  });

  it('starts a match for both seated players once they are ready', async () => {
    const ann = await signIn(ANN);
    const ben = await signIn(BEN);
    const handling = DEFAULT_SETTINGS.handling;
    const room = roomOf(await ann.emitWithAck('room:create', { settings: SETTINGS, handling }));
    roomOf(await ben.emitWithAck('room:join', { roomId: room.id, handling }));
    expect((await ann.emitWithAck('room:start')).ok).toBe(false);

    roomOf(await ann.emitWithAck('room:ready', true));
    roomOf(await ben.emitWithAck('room:ready', true));
    const starts = Promise.all([nextStart(ann), nextStart(ben)]);
    const playing = roomOf(await ann.emitWithAck('room:start'));

    const [forAnn, forBen] = await starts;
    expect(forAnn.playerIds).toEqual(['ann', 'ben']);
    expect(forBen).toEqual(forAnn);
    expect(playing.status).toBe('playing');
    expect(playing.series).toEqual({ playerIds: ['ann', 'ben'], wins: [0, 0], round: 1 });
  });

  it('sends a ranked result only once the match is saved', { timeout: 15_000 }, async () => {
    const saving = new EventEmitter();
    recordMatch.mockImplementationOnce(async () => {
      await once(saving, 'saved');
    });
    const ann = await signIn(ANN);
    const ben = await signIn(BEN);
    const handling = DEFAULT_SETTINGS.handling;
    const result = vi.fn();
    ann.on('ranked:result', result);
    const started = nextStart(ann);
    expect(await ann.emitWithAck('ranked:join', { handling })).toEqual({ ok: true });
    expect(await ben.emitWithAck('ranked:join', { handling })).toEqual({ ok: true });
    await started;
    ben.emit('room:leave');
    await vi.waitFor(() => expect(recordMatch).toHaveBeenCalledOnce());
    await ann.emitWithAck('rooms:watch');
    expect(result).not.toHaveBeenCalled();
    saving.emit('saved');
    await vi.waitFor(() => expect(result).toHaveBeenCalledWith(RESULT));
  });

  it('lists each room with its mode and its players, their rank and who plays', async () => {
    rankOfPlayer.mockImplementation((id) => Promise.resolve(id === 'ann' ? 's_plus' : null));
    const ann = await signIn(ANN);
    const ben = await signIn(BEN);
    const handling = DEFAULT_SETTINGS.handling;
    await ben.emitWithAck('rooms:watch');
    const ranked = nextListing(ben, ([first]) => first?.players[0]?.rank === 's_plus');
    const room = roomOf(await ann.emitWithAck('room:create', { settings: SETTINGS, handling }));
    await ranked;
    roomOf(await ben.emitWithAck('room:join', { roomId: room.id, handling, watching: true }));
    expect(await ben.emitWithAck('rooms:watch')).toEqual([
      {
        id: room.id,
        name: 'Test room',
        mode: 'standard',
        players: [
          { username: 'Ann', rank: 's_plus', playing: true, host: true },
          { username: 'Ben', rank: null, playing: false, host: false },
        ],
        maxPlayers: 4,
        status: 'waiting',
      },
    ]);
  });

  it("tells the room a player's rank and global places once they have loaded", async () => {
    rankOfPlayer.mockImplementation((id) => Promise.resolve(id === 'ben' ? 's_plus' : null));
    const ann = await signIn(ANN);
    const ben = await signIn(BEN);
    const handling = DEFAULT_SETTINGS.handling;
    const room = roomOf(await ann.emitWithAck('room:create', { settings: SETTINGS, handling }));
    const ranked = nextRoom(ann, ({ players }) => players[1]?.rank === 's_plus');
    roomOf(await ben.emitWithAck('room:join', { roomId: room.id, handling }));
    const { players } = await ranked;
    expect(players.map(({ rank }) => rank)).toEqual([null, 's_plus']);
    expect(players[1]?.country).toBe('CH');
    expect(players[1]?.places).toEqual({
      standard: 7,
      sprint: 12,
      highscore: null,
      survival: null,
    });
  });

  it("shows a player's rank when their solo places can't load", async () => {
    rankOfPlayer.mockImplementation(() => Promise.resolve('s_plus'));
    bestsOf.mockRejectedValueOnce(new Error('The database is away.'));
    const ann = await signIn(ANN);
    const handling = DEFAULT_SETTINGS.handling;
    const ranked = nextRoom(ann, ({ players }) => players[0]?.rank === 's_plus');
    roomOf(await ann.emitWithAck('room:create', { settings: SETTINGS, handling }));
    const { players } = await ranked;
    expect(players[0]?.places).toEqual({
      standard: 7,
      sprint: null,
      highscore: null,
      survival: null,
    });
  });

  it('keeps both of two settings changed at once', async () => {
    const ann = await signIn(ANN);
    const handling = DEFAULT_SETTINGS.handling;
    roomOf(await ann.emitWithAck('room:create', { settings: SETTINGS, handling }));
    const [, second] = await Promise.all([
      ann.emitWithAck('room:settings', { name: 'Renamed' }),
      ann.emitWithAck('room:settings', { maxPlayers: 5 }),
    ]);
    expect(roomOf(second).settings).toEqual({ ...SETTINGS, name: 'Renamed', maxPlayers: 5 });
  });

  it.each([[null], [{ maxPlayers: 9 }], [{ name: ' ' }]])(
    'refuses to change the settings to %j',
    async (changes) => {
      const ann = await signIn(ANN);
      const handling = DEFAULT_SETTINGS.handling;
      roomOf(await ann.emitWithAck('room:create', { settings: SETTINGS, handling }));
      expect(await ann.emitWithAck('room:settings', changes as never)).toMatchObject({ ok: false });
    },
  );

  it('forgets a rank that loads after its player left the room', async () => {
    let answer!: (rank: RankId) => void;
    rankOfPlayer.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          answer = resolve;
        }),
    );
    rankOfPlayer.mockImplementation(() => Promise.resolve(null));
    const ann = await signIn(ANN);
    const handling = DEFAULT_SETTINGS.handling;
    roomOf(await ann.emitWithAck('room:create', { settings: SETTINGS, handling }));
    ann.emit('room:leave');
    await ann.emitWithAck('rooms:watch');
    answer('s_plus');
    roomOf(await ann.emitWithAck('room:create', { settings: SETTINGS, handling }));
    const [listed] = await ann.emitWithAck('rooms:watch');
    expect(listed?.players).toEqual([{ username: 'Ann', rank: null, playing: true, host: true }]);
  });

  it('leaves the seat free for others when a player joins to watch', async () => {
    const ann = await signIn(ANN);
    const ben = await signIn(BEN);
    const handling = DEFAULT_SETTINGS.handling;
    const { id: roomId } = roomOf(
      await ann.emitWithAck('room:create', { settings: SETTINGS, handling }),
    );
    const room = roomOf(await ben.emitWithAck('room:join', { roomId, handling, watching: true }));
    expect(room.players.map((player) => player.playing)).toEqual([true, false]);
  });

  it('keeps the seat of a player who opens their room again on a device that only watches', async () => {
    const ann = await signIn(ANN);
    const handling = DEFAULT_SETTINGS.handling;
    const { id: roomId } = roomOf(
      await ann.emitWithAck('room:create', { settings: SETTINGS, handling }),
    );
    const phone = await signIn(ANN);
    const room = roomOf(await phone.emitWithAck('room:join', { roomId, handling, watching: true }));
    expect(room.players.map((player) => player.playing)).toEqual([true]);
  });

  it('gives the match to the other player when one leaves mid-round', async () => {
    const { ann, ben } = await startMatch();
    const ended = nextEnd(ann);
    const alone = nextRoom(
      ann,
      (room) => room.status === 'waiting' && room.players.every((player) => player.id === 'ann'),
    );
    ben.emit('room:leave');

    const end = await ended;
    expect(end).toMatchObject({ winner: 0, reason: 'left' });
    await alone;
    await vi.waitFor(() => expect(recordMatch).toHaveBeenCalledTimes(1));
    const [players, rounds, outcome] = recordMatch.mock.calls[0] ?? [];
    expect(players?.map((player) => player.id)).toEqual(['ann', 'ben']);
    expect(rounds).toHaveLength(1);
    expect(outcome).toEqual({ winner: 0, season: null, ratingChanges: null });
  });

  it('ends the match for no one when the host ends it, and keeps nothing of the round', async () => {
    const { ann, ben } = await startMatch();
    const ended = nextEnd(ben);
    const room = roomOf(await ann.emitWithAck('room:end'));

    expect(await ended).toMatchObject({ winner: null, reason: 'host' });
    expect(room.status).toBe('waiting');
    expect(room.series).toBeNull();
    expect(recordMatch).not.toHaveBeenCalled();
  });
});
