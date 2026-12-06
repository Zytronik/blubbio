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
import { type HandlingSettings, applyOptions, isPlayerInput } from '@blubbio/game';
import {
  MATCH_TICK_MS,
  VS_SCREEN_MS,
  canWatch,
  isRegistered,
  chosenOptionsError,
  LOBBY_MODES,
  isOneOf,
  isRecord,
  lobbyGameMode,
  parseRoomGame,
  roundSettings,
  type LobbyMode,
  type RoomGame,
  parseHandling,
  parseRoomSettings,
  parseSoloProgress,
  parseSoloStart,
  playerIdentity,
  type InputResult,
  type MatchClientEvents,
  type MatchEnd,
  type MatchServerEvents,
  type MatchSyncResult,
  type RankedClientEvents,
  type RankedJoinResult,
  type RankedOverview,
  type RankedQueueStatus,
  type RankedServerEvents,
  type Room,
  type RoomClientEvents,
  type RoomPlayer,
  type RoomResult,
  type RoomServerEvents,
  type RoomSummary,
  type SeriesNext,
  type SessionUser,
  type SocialServerEvents,
  type WatchClientEvents,
  type WatchMatchResult,
  type WatchServerEvents,
  type WatchSoloResult,
} from '@blubbio/shared';
import type { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';
import { TokenService } from '../auth/token.service';
import { FriendshipsService } from '../friends/friendships.service';
import { GameSettingsService } from '../game-settings/game-settings.service';
import { RankedService } from '../ranked/ranked.service';
import { MatchService } from './match.service';
import { MatchmakingService } from './matchmaking.service';
import { PresenceService } from './presence.service';
import { RoomsService } from './rooms.service';
import { RunningGamesService } from './running-games.service';

interface SocketData {
  user: SessionUser;
}
type ClientEvents = RoomClientEvents & MatchClientEvents & WatchClientEvents & RankedClientEvents;
type ServerEvents = RoomServerEvents &
  MatchServerEvents &
  WatchServerEvents &
  SocialServerEvents &
  RankedServerEvents;
type RoomServer = Server<ClientEvents, ServerEvents, Record<string, never>, SocketData>;
type RoomSocket = Socket<ClientEvents, ServerEvents, Record<string, never>, SocketData>;

const LISTING = 'listing';
// The ranked page, for the queue's counts
const RANKED = 'ranked';
const MATCHMAKING_MS = 1000;
const RECONNECT_GRACE_MS = 15_000;
// Between rounds, for the score
const ROUND_PAUSE_MS = 4000;

function playerChannel(playerId: string): string {
  return `player:${playerId}`;
}

function roomChannel(roomId: string): string {
  return `room:${roomId}`;
}

const WATCH_PREFIX = 'watch:';

function soloWatchers(playerId: string): string {
  return `${WATCH_PREFIX}solo:${playerId}`;
}

function matchWatchers(roomId: string): string {
  return `${WATCH_PREFIX}match:${roomId}`;
}

function toPlayer(user: SessionUser, handling: HandlingSettings): RoomPlayer {
  return {
    ...playerIdentity(user),
    connected: true,
    reconnectBy: null,
    handling,
    playing: false,
    ready: false,
  };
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

  private readonly logger = new Logger(RoomsGateway.name);
  private readonly leaveTimers = new Map<string, ReturnType<typeof setTimeout>>();
  // What each room waits for: its round's next tick, or the start of its next round
  private readonly roomTimers = new Map<string, () => void>();

  constructor(
    private readonly rooms: RoomsService,
    private readonly runningGames: RunningGamesService,
    private readonly matches: MatchService,
    private readonly tokens: TokenService,
    private readonly gameSettings: GameSettingsService,
    private readonly presence: PresenceService,
    private readonly friendships: FriendshipsService,
    private readonly matchmaking: MatchmakingService,
    private readonly ranked: RankedService,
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
    setInterval(() => {
      this.matchmake().catch((error: unknown) => this.logger.error('Matchmaking failed', error));
    }, MATCHMAKING_MS);
  }

  async handleConnection(socket: RoomSocket): Promise<void> {
    const { user } = socket.data;
    const { id } = user;
    const cameOnline = this.presence.connected(id);
    await socket.join(playerChannel(id));
    if (cameOnline && isRegistered(user)) await this.announceOnline(user);
    clearTimeout(this.leaveTimers.get(id));
    this.leaveTimers.delete(id);
    const room = this.rooms.setConnected(id, null);
    if (room) {
      await socket.join(roomChannel(room.id));
      this.broadcast(room);
    }
  }

  handleDisconnect(socket: RoomSocket): void {
    const { id } = socket.data.user;
    this.presence.disconnected(id);
    if (this.presence.isOnline(id)) return;
    this.endSolo(id);
    const room = this.rooms.setConnected(id, this.matches.serverTime() + RECONNECT_GRACE_MS);
    if (room) this.broadcast(room);
    if (!room && !this.matchmaking.has(id)) return;
    this.leaveTimers.set(
      id,
      setTimeout(() => {
        this.leaveTimers.delete(id);
        if (this.presence.isOnline(id)) return;
        this.leaveQueue(id);
        this.leaveRoom(id);
      }, RECONNECT_GRACE_MS),
    );
  }

  private async announceOnline({ id, username }: SessionUser): Promise<void> {
    const { friends } = await this.friendships.rows(id).catch(() => ({ friends: [] }));
    // `to([])` would reach everyone
    if (friends.length === 0) return;
    this.server
      .to(friends.map((friend) => playerChannel(friend.id)))
      .emit('friend:online', username);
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
    const settings = parseRoomSettings(request['settings']);
    if (!settings.ok) return settings;
    const handling = parseHandling(request['handling']);
    if (!handling.ok) return handling;
    const player = toPlayer(socket.data.user, handling.value);
    this.leaveQueue(player.id);
    this.leaveRoom(player.id);
    const room = this.rooms.create(player, settings.value, this.startingGame('standard'));
    this.enter(player.id, room);
    return { ok: true, room };
  }

  @SubscribeMessage('room:join')
  join(@ConnectedSocket() socket: RoomSocket, @MessageBody() request: unknown): RoomResult {
    if (!isRecord(request)) return { ok: false, error: 'No room given.' };
    const { roomId } = request;
    if (typeof roomId !== 'string') return { ok: false, error: 'No room given.' };
    const handling = parseHandling(request['handling']);
    if (!handling.ok) return handling;
    const player = toPlayer(socket.data.user, handling.value);
    const current = this.rooms.roomFor(player.id);
    if (current?.id === roomId.toUpperCase()) {
      return { ok: true, room: this.rooms.setHandling(player.id, player.handling) ?? current };
    }
    this.leaveQueue(player.id);
    this.leaveRoom(player.id);
    const result = this.rooms.join(player, roomId);
    if (result.ok) this.enter(player.id, result.room);
    return result;
  }

  @SubscribeMessage('room:leave')
  leave(@ConnectedSocket() socket: RoomSocket): void {
    this.leaveRoom(socket.data.user.id);
  }

  @SubscribeMessage('room:ready')
  ready(@ConnectedSocket() socket: RoomSocket, @MessageBody() ready: unknown): RoomResult {
    if (typeof ready !== 'boolean') return { ok: false, error: 'Ready or not?' };
    return this.changed(this.rooms.setReady(socket.data.user.id, ready));
  }

  @SubscribeMessage('room:play')
  play(@ConnectedSocket() socket: RoomSocket, @MessageBody() playing: unknown): RoomResult {
    if (typeof playing !== 'boolean') return { ok: false, error: 'Play or watch?' };
    return this.changed(this.rooms.setPlaying(socket.data.user.id, playing));
  }

  @SubscribeMessage('room:handling')
  setHandling(@ConnectedSocket() socket: RoomSocket, @MessageBody() handling: unknown): void {
    const parsed = parseHandling(handling);
    if (!parsed.ok) return;
    const room = this.rooms.setHandling(socket.data.user.id, parsed.value);
    if (room) this.broadcast(room);
  }

  @SubscribeMessage('room:settings')
  updateSettings(
    @ConnectedSocket() socket: RoomSocket,
    @MessageBody() settings: unknown,
  ): RoomResult {
    const parsed = parseRoomSettings(settings);
    if (!parsed.ok) return parsed;
    return this.changed(this.rooms.updateSettings(socket.data.user, parsed.value));
  }

  @SubscribeMessage('room:mode')
  changeMode(@ConnectedSocket() socket: RoomSocket, @MessageBody() mode: unknown): RoomResult {
    if (!isOneOf(LOBBY_MODES, mode)) return { ok: false, error: 'Choose a game mode.' };
    return this.changed(this.rooms.updateGame(socket.data.user, this.startingGame(mode)));
  }

  @SubscribeMessage('room:game')
  updateGame(@ConnectedSocket() socket: RoomSocket, @MessageBody() game: unknown): RoomResult {
    const parsed = parseRoomGame(game);
    if (!parsed.ok) return parsed;
    return this.changed(this.rooms.updateGame(socket.data.user, parsed.value));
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
    // Before the room says it's playing, so players have the match when they show it.
    if (result.ok) this.startRound(result.room.id);
    return this.changed(result);
  }

  @SubscribeMessage('room:end')
  end(@ConnectedSocket() socket: RoomSocket): RoomResult {
    const result = this.rooms.end(socket.data.user);
    if (!result.ok) return result;
    const end = this.matches.abort(result.room.id);
    if (end) this.roundEnded(result.room.id, end);
    this.seriesOver(result.room.id, null);
    return result;
  }

  @SubscribeMessage('ranked:watch')
  async watchRanked(@ConnectedSocket() socket: RoomSocket): Promise<RankedOverview> {
    await socket.join(RANKED);
    return {
      ...this.queueStatus(),
      waited: this.matchmaking.waited(socket.data.user.id, Date.now()),
    };
  }

  @SubscribeMessage('ranked:unwatch')
  async unwatchRanked(@ConnectedSocket() socket: RoomSocket): Promise<void> {
    await socket.leave(RANKED);
  }

  // Out of a finished ranked match into the queue; a room of their own they leave first.
  @SubscribeMessage('ranked:join')
  async joinRanked(
    @ConnectedSocket() socket: RoomSocket,
    @MessageBody() request: unknown,
  ): Promise<RankedJoinResult> {
    const { user } = socket.data;
    if (!isRegistered(user)) return { ok: false, error: 'Make an account to play ranked.' };
    const handling = parseHandling(isRecord(request) ? request['handling'] : undefined);
    if (!handling.ok) return handling;
    const room = this.rooms.roomFor(user.id);
    if (room && !room.ranked) return { ok: false, error: 'Leave your room to play ranked.' };
    if (room?.status === 'playing') return { ok: false, error: "You're in a ranked match." };
    if (room) this.leaveRoom(user.id);
    const { rating } = await this.ranked.rating(user.id);
    this.matchmaking.join(toPlayer(user, handling.value), rating, Date.now());
    this.broadcastQueue();
    return { ok: true };
  }

  @SubscribeMessage('ranked:leave')
  leaveRanked(@ConnectedSocket() socket: RoomSocket): void {
    this.leaveQueue(socket.data.user.id);
  }

  @SubscribeMessage('solo:start')
  startSolo(@ConnectedSocket() socket: RoomSocket, @MessageBody() body: unknown): void {
    const start = parseSoloStart(body);
    const played = start && this.gameSettings.known(start.settingsId, start.mode);
    if (!start || !played || chosenOptionsError(played.settings, start) !== null) return;
    const { user } = socket.data;
    const settings = applyOptions(played.settings, start);
    const game = this.runningGames.start(user, start, played, settings);
    this.server.to(soloWatchers(user.id)).emit('watched:solo', game);
  }

  @SubscribeMessage('solo:progress')
  soloProgress(@ConnectedSocket() socket: RoomSocket, @MessageBody() body: unknown): void {
    const progress = parseSoloProgress(body);
    const { id } = socket.data.user;
    if (progress && this.runningGames.progress(id, progress)) {
      this.server.to(soloWatchers(id)).emit('watched:progress', progress);
    }
  }

  @SubscribeMessage('solo:end')
  soloEnd(@ConnectedSocket() socket: RoomSocket): void {
    this.endSolo(socket.data.user.id);
  }

  @SubscribeMessage('watch:solo')
  async watchSolo(
    @ConnectedSocket() socket: RoomSocket,
    @MessageBody() playerId: unknown,
  ): Promise<WatchSoloResult> {
    if (typeof playerId !== 'string') return { ok: false, error: 'No player given.' };
    const { user } = socket.data;
    const isFriend = isRegistered(user) && (await this.friendships.areFriends(user.id, playerId));
    if (!canWatch(user, isFriend)) {
      return { ok: false, error: 'You can watch the games of your friends.' };
    }
    await this.stopWatching(socket);
    const game = this.runningGames.get(playerId);
    if (!game) return { ok: false, error: "They aren't playing right now." };
    await socket.join(soloWatchers(playerId));
    return { ok: true, game };
  }

  @SubscribeMessage('watch:match')
  async watchMatch(
    @ConnectedSocket() socket: RoomSocket,
    @MessageBody() roomId: unknown,
  ): Promise<WatchMatchResult> {
    if (!canWatch(socket.data.user)) return { ok: false, error: 'Only admins can watch games.' };
    if (typeof roomId !== 'string') return { ok: false, error: 'No room given.' };
    await this.stopWatching(socket);
    const snapshot = this.matches.snapshot(roomId);
    if (!snapshot) return { ok: false, error: 'No game is on in this room right now.' };
    // Also for the room's next games
    await socket.join(matchWatchers(roomId));
    return { ok: true, snapshot, usernames: this.matches.usernames(roomId) };
  }

  @SubscribeMessage('watch:stop')
  async stopWatch(@ConnectedSocket() socket: RoomSocket): Promise<void> {
    await this.stopWatching(socket);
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
    this.server.to(matchWatchers(room.id)).emit('watched:input', seated);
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
    this.server.to(matchWatchers(roomId)).emit('watched:tick', ticked.tick);
    if (!ticked.end) return;
    this.roundEnded(roomId, ticked.end);
    const next = this.rooms.roundEnded(roomId, ticked.end);
    if (next) this.continueSeries(roomId, next);
  }

  private roundEnded(roomId: string, end: MatchEnd): void {
    this.stopTimer(roomId);
    this.server.to(roomChannel(roomId)).emit('match:end', end);
    this.server.to(matchWatchers(roomId)).emit('watched:matchEnd', end);
  }

  private endSolo(playerId: string): void {
    if (this.runningGames.end(playerId)) {
      this.server.to(soloWatchers(playerId)).emit('watched:soloEnd');
    }
  }

  private async stopWatching(socket: RoomSocket): Promise<void> {
    const channels = [...socket.rooms].filter((channel) => channel.startsWith(WATCH_PREFIX));
    await Promise.all(channels.map((channel) => socket.leave(channel)));
  }

  // A mode's default variant: ranked's for versus
  private startingGame(mode: LobbyMode): RoomGame {
    return { mode, settings: this.gameSettings.currentFor(lobbyGameMode(mode)).settings };
  }

  private startRound(roomId: string): void {
    const players = this.rooms.seriesPlayers(roomId);
    if (!players) return;
    const room = this.rooms.get(roomId);
    if (!room) return;
    const start = this.matches.start(roomId, players, roundSettings(room.game));
    this.server.to(roomChannel(roomId)).emit('match:start', start);
    this.server
      .to(matchWatchers(roomId))
      .emit('watched:match', start, this.matches.usernames(roomId));
    const ticking = setInterval(() => this.tick(roomId), MATCH_TICK_MS);
    this.setTimer(roomId, () => clearInterval(ticking));
  }

  private startRoundIn(roomId: string, ms: number): void {
    const waiting = setTimeout(() => {
      this.roomTimers.delete(roomId);
      this.startRound(roomId);
    }, ms);
    this.setTimer(roomId, () => clearTimeout(waiting));
  }

  private setTimer(roomId: string, stop: () => void): void {
    this.stopTimer(roomId);
    this.roomTimers.set(roomId, stop);
  }

  private stopTimer(roomId: string): void {
    this.roomTimers.get(roomId)?.();
    this.roomTimers.delete(roomId);
  }

  // The next round after a pause for the score, or the end of the series
  private continueSeries(roomId: string, next: SeriesNext): void {
    if (next.over) {
      this.seriesOver(roomId, next.winner);
      return;
    }
    this.startRoundIn(roomId, ROUND_PAUSE_MS);
    const room = this.rooms.get(roomId);
    if (room) this.broadcast(room);
  }

  private seriesOver(roomId: string, winner: number | null): void {
    this.stopTimer(roomId);
    const room = this.rooms.finish(roomId);
    const playerIds = room?.series?.playerIds ?? [];
    if (room?.ranked && winner !== null) {
      this.settleRanked(roomId, playerIds, winner).catch((error: unknown) => {
        this.logger.error('Settling a ranked match failed', error);
        this.matches.closeSeries(roomId, winner);
      });
    } else {
      this.matches.closeSeries(roomId, winner);
    }
    if (room) this.broadcast(room);
    if (room?.ranked) this.broadcastQueue();
  }

  // Both ratings move, then the match is saved with what it did to them.
  private async settleRanked(roomId: string, playerIds: string[], winner: number): Promise<void> {
    const winnerId = playerIds[winner];
    const loserId = playerIds.find((id) => id !== winnerId);
    if (winnerId === undefined || loserId === undefined) return;
    const [won, lost] = await this.ranked.settle(winnerId, loserId);
    const changes = playerIds.map((id) => (id === winnerId ? won.change : lost.change));
    this.matches.closeSeries(roomId, winner, changes);
    this.server.to(playerChannel(winnerId)).emit('ranked:result', won);
    this.server.to(playerChannel(loserId)).emit('ranked:result', lost);
  }

  // Those waiting the longest first, each in a ranked room with the opponent the queue found.
  // Both see who they're up against before the first round starts.
  private async matchmake(): Promise<void> {
    const pairs = this.matchmaking.match(
      Date.now(),
      (id) => this.presence.isOnline(id) && this.rooms.roomFor(id) === null,
    );
    for (const players of pairs) {
      const room = this.rooms.createRanked(players, this.startingGame('standard'));
      for (const { id } of players) {
        this.server.in(playerChannel(id)).socketsJoin(roomChannel(room.id));
      }
      const found = await this.ranked.matchFound(
        room.id,
        players.map((player) => player.id),
      );
      for (const { id } of players) this.server.to(playerChannel(id)).emit('ranked:found', found);
      this.broadcast(room);
      this.startRoundIn(room.id, VS_SCREEN_MS);
    }
    if (pairs.length > 0) this.broadcastQueue();
  }

  private leaveQueue(playerId: string): void {
    if (this.matchmaking.leave(playerId)) this.broadcastQueue();
  }

  private queueStatus(): RankedQueueStatus {
    return { queued: this.matchmaking.size, playing: this.rooms.playersInMatches(true) };
  }

  private broadcastQueue(): void {
    this.server.to(RANKED).emit('ranked:status', this.queueStatus());
  }

  private enter(playerId: string, room: Room): void {
    this.server.in(playerChannel(playerId)).socketsJoin(roomChannel(room.id));
    this.broadcast(room);
  }

  private leaveRoom(playerId: string): void {
    const room = this.rooms.roomFor(playerId);
    if (room) {
      const end = this.matches.leave(room.id, playerId);
      if (end) this.roundEnded(room.id, end);
      const next = this.rooms.seriesLeft(room.id, playerId, end);
      if (next) this.continueSeries(room.id, next);
    }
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
