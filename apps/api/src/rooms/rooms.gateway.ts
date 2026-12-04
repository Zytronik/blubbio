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
import {
  canSpectate,
  parseLiveGameProgress,
  parseLiveGameStart,
  roomSettingsError,
  type Room,
  type RoomClientEvents,
  type RoomPlayer,
  type RoomResult,
  type RoomServerEvents,
  type RoomSettings,
  type RoomSummary,
  type SessionUser,
  type SpectateResult,
} from '@blubbio/shared';
import type { Server, Socket } from 'socket.io';
import { TokenService } from '../auth/token.service';
import { RoomsService } from './rooms.service';
import { RunningGamesService } from './running-games.service';

interface SocketData {
  user: SessionUser;
}
type RoomServer = Server<RoomClientEvents, RoomServerEvents, Record<string, never>, SocketData>;
type RoomSocket = Socket<RoomClientEvents, RoomServerEvents, Record<string, never>, SocketData>;

const LISTING = 'listing';
const RECONNECT_GRACE_MS = 15_000;

function playerChannel(playerId: string): string {
  return `player:${playerId}`;
}

function roomChannel(roomId: string): string {
  return `room:${roomId}`;
}

const SPECTATE_PREFIX = 'spectate:';

function spectateChannel(playerId: string): string {
  return `${SPECTATE_PREFIX}${playerId}`;
}

function toPlayer({ id, username, role }: SessionUser): RoomPlayer {
  return { id, username, isGuest: role === 'guest', connected: true };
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

  constructor(
    private readonly rooms: RoomsService,
    private readonly runningGames: RunningGamesService,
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
    this.endGameOf(id);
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
  create(@ConnectedSocket() socket: RoomSocket, @MessageBody() settings: unknown): RoomResult {
    const error = roomSettingsError(settings);
    if (error !== null) return { ok: false, error };
    const player = toPlayer(socket.data.user);
    this.leaveRoom(player.id);
    const room = this.rooms.create(player, settings as RoomSettings);
    this.enter(player.id, room);
    return { ok: true, room };
  }

  @SubscribeMessage('room:join')
  join(@ConnectedSocket() socket: RoomSocket, @MessageBody() roomId: unknown): RoomResult {
    if (typeof roomId !== 'string') return { ok: false, error: 'No room given.' };
    const player = toPlayer(socket.data.user);
    const current = this.rooms.roomFor(player.id);
    if (current?.id === roomId.toUpperCase()) return { ok: true, room: current };
    this.leaveRoom(player.id);
    const result = this.rooms.join(player, roomId);
    if (result.ok) this.enter(player.id, result.room);
    return result;
  }

  @SubscribeMessage('room:leave')
  leave(@ConnectedSocket() socket: RoomSocket): void {
    this.leaveRoom(socket.data.user.id);
  }

  @SubscribeMessage('room:settings')
  updateSettings(
    @ConnectedSocket() socket: RoomSocket,
    @MessageBody() settings: unknown,
  ): RoomResult {
    const error = roomSettingsError(settings);
    if (error !== null) return { ok: false, error };
    return this.changed(this.rooms.updateSettings(socket.data.user.id, settings as RoomSettings));
  }

  @SubscribeMessage('room:kick')
  kick(@ConnectedSocket() socket: RoomSocket, @MessageBody() playerId: unknown): RoomResult {
    if (typeof playerId !== 'string') return { ok: false, error: 'No player given.' };
    const result = this.rooms.kick(socket.data.user.id, playerId);
    if (result.ok) {
      this.server.to(playerChannel(playerId)).emit('room:kicked', result.room.settings.name);
      this.left(playerId, result.room.id);
    }
    return this.changed(result);
  }

  @SubscribeMessage('room:host')
  makeHost(@ConnectedSocket() socket: RoomSocket, @MessageBody() playerId: unknown): RoomResult {
    if (typeof playerId !== 'string') return { ok: false, error: 'No player given.' };
    return this.changed(this.rooms.makeHost(socket.data.user.id, playerId));
  }

  @SubscribeMessage('room:start')
  start(@ConnectedSocket() socket: RoomSocket): RoomResult {
    return this.changed(this.rooms.start(socket.data.user.id));
  }

  @SubscribeMessage('room:end')
  end(@ConnectedSocket() socket: RoomSocket): RoomResult {
    return this.changed(this.rooms.end(socket.data.user.id));
  }

  @SubscribeMessage('game:start')
  startGame(@ConnectedSocket() socket: RoomSocket, @MessageBody() body: unknown): void {
    const start = parseLiveGameStart(body);
    if (!start) return;
    const { user } = socket.data;
    const game = this.runningGames.start(user, start);
    this.server.to(spectateChannel(user.id)).emit('spectate:game', game);
  }

  @SubscribeMessage('game:progress')
  progress(@ConnectedSocket() socket: RoomSocket, @MessageBody() body: unknown): void {
    const progress = parseLiveGameProgress(body);
    const { id } = socket.data.user;
    if (progress && this.runningGames.progress(id, progress)) {
      this.server.to(spectateChannel(id)).emit('spectate:progress', progress);
    }
  }

  @SubscribeMessage('game:end')
  endGame(@ConnectedSocket() socket: RoomSocket): void {
    this.endGameOf(socket.data.user.id);
  }

  @SubscribeMessage('game:spectate')
  async spectate(
    @ConnectedSocket() socket: RoomSocket,
    @MessageBody() playerId: unknown,
  ): Promise<SpectateResult> {
    if (!canSpectate(socket.data.user)) return { ok: false, error: 'Only admins can watch games.' };
    if (typeof playerId !== 'string') return { ok: false, error: 'No player given.' };
    await this.stopSpectating(socket);
    const game = this.runningGames.get(playerId);
    if (!game) return { ok: false, error: "They aren't playing right now." };
    await socket.join(spectateChannel(playerId));
    return { ok: true, game };
  }

  @SubscribeMessage('game:unspectate')
  async unspectate(@ConnectedSocket() socket: RoomSocket): Promise<void> {
    await this.stopSpectating(socket);
  }

  private endGameOf(playerId: string): void {
    if (this.runningGames.end(playerId)) {
      this.server.to(spectateChannel(playerId)).emit('spectate:end');
    }
  }

  private async stopSpectating(socket: RoomSocket): Promise<void> {
    const channels = [...socket.rooms].filter((room) => room.startsWith(SPECTATE_PREFIX));
    await Promise.all(channels.map((channel) => socket.leave(channel)));
  }

  private async isOnline(playerId: string): Promise<boolean> {
    return (await this.server.in(playerChannel(playerId)).fetchSockets()).length > 0;
  }

  private enter(playerId: string, room: Room): void {
    this.server.in(playerChannel(playerId)).socketsJoin(roomChannel(room.id));
    this.broadcast(room);
  }

  private leaveRoom(playerId: string): void {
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
