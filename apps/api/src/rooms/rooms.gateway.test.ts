import { type INestApplication, Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { VERSUS_SETTINGS } from '@blubbio/game';
import {
  DEFAULT_SETTINGS,
  type MatchClientEvents,
  type MatchEnd,
  type MatchServerEvents,
  type MatchStart,
  type ModeSettings,
  type Room,
  type RoomClientEvents,
  type RoomResult,
  type RoomServerEvents,
  type RoomSettings,
  type SessionUser,
} from '@blubbio/shared';
import { type Socket, io } from 'socket.io-client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TokenService } from '../auth/token.service';
import { SocketAdapter } from '../common/socket-adapter';
import { FriendshipsService } from '../friends/friendships.service';
import { GameSettingsService } from '../game-settings/game-settings.service';
import { GamesService } from '../games/games.service';
import { RankedService } from '../ranked/ranked.service';
import { MatchService } from './match.service';
import { MatchmakingService } from './matchmaking.service';
import { PresenceService } from './presence.service';
import { RoomsGateway } from './rooms.gateway';
import { RoomsService } from './rooms.service';
import { RunningGamesService } from './running-games.service';

type Client = Socket<RoomServerEvents & MatchServerEvents, RoomClientEvents & MatchClientEvents>;

// A player's access token is their id here: the fake token service knows them by it.
const ANN: SessionUser = { id: 'ann', username: 'Ann', role: 'user', country: 'CH' };
const BEN: SessionUser = { id: 'ben', username: 'Ben', role: 'user', country: 'CH' };
const PLAYERS = [ANN, BEN];

const SETTINGS: RoomSettings = { name: 'Test room', maxPlayers: 4, isPrivate: false, firstTo: 3 };

const VERSUS: ModeSettings = {
  id: 1,
  mode: 'versus',
  variant: 'standard',
  settings: VERSUS_SETTINGS,
  since: '2026-01-01T00:00:00.000Z',
  savedBy: null,
};

const recordMatch = vi.fn(
  (..._match: Parameters<GamesService['recordMatch']>): Promise<void> => Promise.resolve(),
);

// The real rooms, matches and presence, in memory as in production; whatever needs the
// database answers with test data.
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
    { provide: RankedService, useValue: {} },
  ],
})
class TestRoomsModule {}

let app: INestApplication;
let url: string;
const clients: Client[] = [];

// Rooms live in memory: every test gets its own server.
beforeEach(async () => {
  recordMatch.mockClear();
  app = await NestFactory.create(TestRoomsModule, { logger: false });
  app.useWebSocketAdapter(new SocketAdapter(app, []));
  await app.listen(0, '127.0.0.1');
  url = await app.getUrl();
});

// Leaving first ends any match, so no round keeps ticking after its test.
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

// The next room update `wanted` accepts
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

function roomOf(result: RoomResult): Room {
  if (!result.ok) throw new Error(result.error);
  return result.room;
}

// Ann hosts, Ben joins, both are seated and ready, Ann starts the first round.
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

  it('gives the match to the other player when one leaves mid-round', async () => {
    const { ann, ben } = await startMatch();
    const ended = nextEnd(ann);
    const waiting = nextRoom(ann, (room) => room.status === 'waiting');
    ben.emit('room:leave');

    const end = await ended;
    expect(end).toMatchObject({ winner: 0, reason: 'left' });
    const room = await waiting;
    expect(room.players.map((player) => player.id)).toEqual(['ann']);
    await vi.waitFor(() => expect(recordMatch).toHaveBeenCalledTimes(1));
    const [players, rounds, winner] = recordMatch.mock.calls[0] ?? [];
    expect(players?.map((player) => player.id)).toEqual(['ann', 'ben']);
    expect(rounds).toHaveLength(1);
    expect(winner).toBe(0);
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
