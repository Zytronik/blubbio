import {
  ConnectedSocket,
  MessageBody,
  type OnGatewayConnection,
  type OnGatewayDisconnect,
  type OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { type HandlingSettings, isPlayerInput } from '@blubbio/game';
import {
  MATCH_TICK_MS,
  SOLO_MODES,
  handlingError,
  isOneOf,
  isRecord,
  roomSettingsError,
  type InputResult,
  type MatchClientEvents,
  type MatchEnd,
  type MatchServerEvents,
  type MatchSyncResult,
  type Room,
  type RoomClientEvents,
  type RoomPlayer,
  type RoomResult,
  type RoomServerEvents,
  type RoomSettings,
  type RoomSummary,
  type SessionUser,
} from '@blubbio/shared';
import type { Server, Socket } from 'socket.io';
import { TokenService } from '../auth/token.service';
import { MatchService } from './match.service';
import { RoomsService } from './rooms.service';
import { RunningGamesService } from './running-games.service';

interface SocketData {
  user: SessionUser;
}
type ClientEvents = RoomClientEvents & MatchClientEvents;
type ServerEvents = RoomServerEvents & MatchServerEvents;
type RoomServer = Server<ClientEvents, ServerEvents, Record<string, never>, SocketData>;
type RoomSocket = Socket<ClientEvents, ServerEvents, Record<string, never>, SocketData>;

const LISTING = 'listing';
const RECONNECT_GRACE_MS = 15_000;

function playerChannel(playerId: string): string {
  return `player:${playerId}`;
}

function roomChannel(roomId: string): string {
  return `room:${roomId}`;
}

function toPlayer({ id, username, role }: SessionUser, handling: HandlingSettings): RoomPlayer {
  return { id, username, isGuest: role === 'guest', connected: true, handling };
}

@WebSocketGateway()
export class RoomsGateway
  implements
    OnGatewayInit<RoomServer>,
    OnGatewayConnection<RoomSocket>,
    OnGatewayDisconnect<RoomSocket>
{
  @WebSocketServer()
  private readonly server: RoomServer;

  private readonly leaveTimers = new Map<string, ReturnType<typeof setTimeout>>();
  private readonly tickTimers = new Map<string, ReturnType<typeof setInterval>>();

  constructor(
    private readonly rooms: RoomsService,
    private readonly runningGames: RunningGamesService,
    private readonly matches: MatchService,
    private readonly tokens: TokenService,
  ) {}

  afterInit(server: RoomServer): void {
    server.use((socket, next) => {
      const token: unknown = socket.handshake.auth['token'];
      const user = typeof token === 'string' ? this.tokens.verifyAccessToken(token) : null;
      if (!user) {
        next(new Error('unauthorized'));
        return;
      }
      socket.data.user = user;
      next();
    });
  }

  async handleConnection(socket: RoomSocket): Promise<void> {
    const { id } = socket.data.user;
    await socket.join(playerChannel(id));
    clearTimeout(this.leaveTimers.get(id));
    this.leaveTimers.delete(id);
    const room = this.rooms.setConnected(id, true);
    if (room) {
      await socket.join(roomChannel(room.id));
      this.broadcast(room);
    }
  }

  async handleDisconnect(socket: RoomSocket): Promise<void> {
    const { id } = socket.data.user;
    if (await this.isOnline(id)) return;
    this.runningGames.end(id);
    const room = this.rooms.setConnected(id, false);
    if (!room) return;
    this.broadcast(room);
    this.leaveTimers.set(
      id,
      setTimeout(() => {
        this.leaveTimers.delete(id);
        void this.isOnline(id).then((online) => {
          if (!online) this.leaveRoom(id);
        });
      }, RECONNECT_GRACE_MS),
    );
  }

  @SubscribeMessage('rooms:watch')
  async watch(@ConnectedSocket() socket: RoomSocket): Promise<RoomSummary[]> {
    await socket.join(LISTING);
    return this.rooms.publicRooms();
  }

  @SubscribeMessage('rooms:unwatch')
  async unwatch(@ConnectedSocket() socket: RoomSocket): Promise<void> {
    await socket.leave(LISTING);
  }

  @SubscribeMessage('room:create')
  create(@ConnectedSocket() socket: RoomSocket, @MessageBody() request: unknown): RoomResult {
    if (!isRecord(request)) return { ok: false, error: 'Room settings are missing.' };
    const error = roomSettingsError(request['settings']) ?? handlingError(request['handling']);
    if (error !== null) return { ok: false, error };
    const player = toPlayer(socket.data.user, request['handling'] as HandlingSettings);
    this.leaveRoom(player.id);
    const room = this.rooms.create(player, request['settings'] as RoomSettings);
    this.enter(player.id, room);
    return { ok: true, room };
  }

  @SubscribeMessage('room:join')
  join(@ConnectedSocket() socket: RoomSocket, @MessageBody() request: unknown): RoomResult {
    const roomId = isRecord(request) ? request['roomId'] : undefined;
    if (!isRecord(request) || typeof roomId !== 'string')
      return { ok: false, error: 'No room given.' };
    const error = handlingError(request['handling']);
    if (error !== null) return { ok: false, error };
    const player = toPlayer(socket.data.user, request['handling'] as HandlingSettings);
    const current = this.rooms.roomFor(player.id);
    if (current?.id === roomId.toUpperCase()) {
      return { ok: true, room: this.rooms.setHandling(player.id, player.handling) ?? current };
    }
    this.leaveRoom(player.id);
    const result = this.rooms.join(player, roomId);
    if (result.ok) this.enter(player.id, result.room);
    return result;
  }

  @SubscribeMessage('room:leave')
  leave(@ConnectedSocket() socket: RoomSocket): void {
    this.leaveRoom(socket.data.user.id);
  }

  @SubscribeMessage('room:handling')
  setHandling(@ConnectedSocket() socket: RoomSocket, @MessageBody() handling: unknown): void {
    if (handlingError(handling) !== null) return;
    const room = this.rooms.setHandling(socket.data.user.id, handling as HandlingSettings);
    if (room) this.broadcast(room);
  }

  @SubscribeMessage('room:settings')
  updateSettings(
    @ConnectedSocket() socket: RoomSocket,
    @MessageBody() settings: unknown,
  ): RoomResult {
    const error = roomSettingsError(settings);
    if (error !== null) return { ok: false, error };
    return this.changed(this.rooms.updateSettings(socket.data.user, settings as RoomSettings));
  }

  @SubscribeMessage('room:kick')
  kick(@ConnectedSocket() socket: RoomSocket, @MessageBody() playerId: unknown): RoomResult {
    if (typeof playerId !== 'string') return { ok: false, error: 'No player given.' };
    const result = this.rooms.kick(socket.data.user, playerId);
    if (result.ok) {
      this.server.to(playerChannel(playerId)).emit('room:kicked', result.room.settings.name);
      this.left(playerId, result.room.id);
    }
    return this.changed(result);
  }

  @SubscribeMessage('room:host')
  makeHost(@ConnectedSocket() socket: RoomSocket, @MessageBody() playerId: unknown): RoomResult {
    if (typeof playerId !== 'string') return { ok: false, error: 'No player given.' };
    return this.changed(this.rooms.makeHost(socket.data.user, playerId));
  }

  @SubscribeMessage('room:start')
  start(@ConnectedSocket() socket: RoomSocket): RoomResult {
    const result = this.rooms.start(socket.data.user);
    if (result.ok) {
      const { id } = result.room;
      // Before the room says it's playing, so players have the match when they show it.
      this.server.to(roomChannel(id)).emit('match:start', this.matches.start(result.room));
      this.tickTimers.set(
        id,
        setInterval(() => this.tick(id), MATCH_TICK_MS),
      );
    }
    return this.changed(result);
  }

  @SubscribeMessage('room:end')
  end(@ConnectedSocket() socket: RoomSocket): RoomResult {
    const result = this.rooms.end(socket.data.user);
    if (result.ok) {
      const end = this.matches.abort(result.room.id);
      if (end) this.stopMatch(result.room.id, end);
    }
    return this.changed(result);
  }

  @SubscribeMessage('game:start')
  startGame(@ConnectedSocket() socket: RoomSocket, @MessageBody() mode: unknown): void {
    if (isOneOf(SOLO_MODES, mode)) this.runningGames.start(socket.data.user, mode);
  }

  @SubscribeMessage('game:end')
  endGame(@ConnectedSocket() socket: RoomSocket): void {
    this.runningGames.end(socket.data.user.id);
  }

  @SubscribeMessage('clock:sync')
  clock(): number {
    return this.matches.serverTime();
  }

  @SubscribeMessage('match:input')
  input(@ConnectedSocket() socket: RoomSocket, @MessageBody() input: unknown): InputResult {
    const { id } = socket.data.user;
    const room = this.rooms.roomFor(id);
    const seated = room && isPlayerInput(input) ? this.matches.input(room.id, id, input) : null;
    if (!room || !seated) return { ok: false };
    socket.to(roomChannel(room.id)).emit('match:input', seated);
    return { ok: true, t: seated.input.t };
  }

  @SubscribeMessage('match:sync')
  sync(@ConnectedSocket() socket: RoomSocket): MatchSyncResult {
    const room = this.rooms.roomFor(socket.data.user.id);
    const snapshot = room && this.matches.snapshot(room.id);
    return snapshot ? { ok: true, snapshot } : { ok: false };
  }

  private tick(roomId: string): void {
    const ticked = this.matches.tick(roomId);
    if (!ticked) return;
    this.server.to(roomChannel(roomId)).emit('match:tick', ticked.tick);
    if (ticked.end) this.matchOver(roomId, ticked.end);
  }

  private stopMatch(roomId: string, end: MatchEnd): void {
    clearInterval(this.tickTimers.get(roomId));
    this.tickTimers.delete(roomId);
    this.server.to(roomChannel(roomId)).emit('match:end', end);
  }

  private matchOver(roomId: string, end: MatchEnd): void {
    this.stopMatch(roomId, end);
    const room = this.rooms.finish(roomId);
    if (room) this.broadcast(room);
  }

  private async isOnline(playerId: string): Promise<boolean> {
    return (await this.server.in(playerChannel(playerId)).fetchSockets()).length > 0;
  }

  private enter(playerId: string, room: Room): void {
    this.server.in(playerChannel(playerId)).socketsJoin(roomChannel(room.id));
    this.broadcast(room);
  }

  private leaveRoom(playerId: string): void {
    const room = this.rooms.roomFor(playerId);
    const end = room && this.matches.leave(room.id, playerId);
    if (room && end) this.matchOver(room.id, end);
    const left = this.rooms.leave(playerId);
    if (!left) return;
    this.left(playerId, left.roomId);
    if (left.room) this.broadcast(left.room);
    else this.broadcastListing();
  }

  private left(playerId: string, roomId: string): void {
    this.server.in(playerChannel(playerId)).socketsLeave(roomChannel(roomId));
    this.server.to(playerChannel(playerId)).emit('room:update', null);
  }

  private changed(result: RoomResult): RoomResult {
    if (result.ok) this.broadcast(result.room);
    return result;
  }

  private broadcast(room: Room): void {
    this.server.to(roomChannel(room.id)).emit('room:update', room);
    this.broadcastListing();
  }

  private broadcastListing(): void {
    this.server.to(LISTING).emit('rooms:list', this.rooms.publicRooms());
  }
}
