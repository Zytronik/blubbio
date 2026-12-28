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
import { type HandlingSettings, type Ms, applyOptions, parsePlayerInput } from '@blubbio/game';
import {
  MATCH_TICK_MS,
  VS_SCREEN_MS,
  canWatch,
  isAdmin,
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
  parseWatchEdit,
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
  type WatchEditResult,
  type WatchSoloResult,
  NO_PLACES,
  ROUND_PAUSE_MS,
  type AdminMessage,
  type FriendNoticeKind,
} from '@blubbio/shared';
import type { Server, Socket } from 'socket.io';
import { Logger, type OnModuleDestroy } from '@nestjs/common';
import { KeyedTimers } from '../common/keyed-timers';
import { TokenService } from '../auth/token.service';
import { FriendshipsService } from '../friends/friendships.service';
import { GameSettingsService } from '../game-settings/game-settings.service';
import { ProfileRecordsService } from '../games/profile-records.service';
import { RankedService } from '../ranked/ranked.service';
import { MatchService } from './match.service';
import { MatchmakingService, type Pair } from './matchmaking.service';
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
const RANKED = 'ranked';
const MATCHMAKING_MS = 1000;
const PAIRING = 'pairing';
const RECONNECT_GRACE_MS = 15_000;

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
    country: user.country,
    rank: null,
    places: NO_PLACES,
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
    OnGatewayDisconnect<RoomSocket>,
    OnModuleDestroy
{
  @WebSocketServer()
  private readonly server: RoomServer;

  private readonly logger = new Logger(RoomsGateway.name);
  private readonly leaveTimers = new KeyedTimers();
  private readonly roomTimers = new KeyedTimers();
  private readonly pairing = new KeyedTimers();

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
    private readonly records: ProfileRecordsService,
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
    this.pairing.every(PAIRING, MATCHMAKING_MS, () => {
      this.matchmake().catch((error: unknown) => this.logger.error('Matchmaking failed', error));
    });
  }

  onModuleDestroy(): void {
    for (const timers of [this.leaveTimers, this.roomTimers, this.pairing]) timers.stopAll();
  }

  async handleConnection(socket: RoomSocket): Promise<void> {
    const { user } = socket.data;
    const { id } = user;
    const cameOnline = this.presence.connected(user);
    this.presence.seen(user);
    this.leaveTimers.stop(id);
    const room = this.rooms.setConnected(id, null);
    if (!room) socket.emit('room:update', null);
    await socket.join(playerChannel(id));
    this.sendWaited(id);
    if (room) {
      await socket.join(roomChannel(room.id));
      this.broadcast(room);
    }
    if (cameOnline && isRegistered(user)) await this.announceOnline(user);
  }

  handleDisconnect(socket: RoomSocket): void {
    const { user } = socket.data;
    const { id } = user;
    this.presence.disconnected(id);
    if (this.presence.isOnline(id)) return;
    this.presence.seen(user);
    this.endSolo(id);
    const room = this.rooms.setConnected(id, this.matches.serverTime() + RECONNECT_GRACE_MS);
    if (room) this.broadcast(room);
    if (!room && !this.matchmaking.has(id)) return;
    this.leaveTimers.after(id, RECONNECT_GRACE_MS, () => {
      if (this.presence.isOnline(id)) return;
      this.leaveQueue(id);
      this.leaveRoom(id);
    });
  }

  private async announceOnline({ id, username }: SessionUser): Promise<void> {
    const { friends } = await this.friendships.rows(id).catch(() => ({ friends: [] }));
    if (friends.length === 0) return;
    this.server
      .to(friends.map((friend) => playerChannel(friend.id)))
      .emit('friend:online', username);
  }

  sendMessage(playerId: string | null, message: AdminMessage): void {
    const to = playerId === null ? this.server : this.server.to(playerChannel(playerId));
    to.emit('admin:message', message);
  }

  tellPlayer(playerId: string, event: FriendNoticeKind, username: string): void {
    this.server.to(playerChannel(playerId)).emit(event, username);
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
    return this.switchRoom(player, () => ({
      ok: true,
      room: this.rooms.create(player, settings.value, this.startingGame('standard')),
    }));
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
    const watching = request['watching'] === true;
    return this.switchRoom(player, () => this.rooms.join(player, roomId, watching));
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
    @MessageBody() changes: unknown,
  ): RoomResult {
    return this.changed(this.rooms.updateSettings(socket.data.user, changes));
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
      waited: this.waited(socket.data.user.id),
    };
  }

  @SubscribeMessage('ranked:unwatch')
  async unwatchRanked(@ConnectedSocket() socket: RoomSocket): Promise<void> {
    await socket.leave(RANKED);
  }

  @SubscribeMessage('ranked:join')
  async joinRanked(
    @ConnectedSocket() socket: RoomSocket,
    @MessageBody() request: unknown,
  ): Promise<RankedJoinResult> {
    const { user } = socket.data;
    if (!isRegistered(user)) return { ok: false, error: 'Make an account to play ranked.' };
    const handling = parseHandling(isRecord(request) ? request['handling'] : undefined);
    if (!handling.ok) return handling;
    this.matchmaking.startJoining(user.id);
    const result = await this.queueRanked(toPlayer(user, handling.value));
    if (result.ok) this.queueChanged(user.id);
    else this.leaveQueue(user.id);
    return result;
  }

  private async queueRanked(player: RoomPlayer): Promise<RankedJoinResult> {
    const { id } = player;
    const { rating } = await this.ranked.rating(id);
    if (!this.presence.isOnline(id)) return { ok: false, error: 'Reconnect to play ranked.' };
    const room = this.rooms.roomFor(id);
    if (room && !room.ranked) return { ok: false, error: 'Leave your room to play ranked.' };
    if (room?.status === 'playing') return { ok: false, error: "You're in a ranked match." };
    if (room) this.leaveRoom(id);
    if (!this.matchmaking.join(player, rating, Date.now())) {
      return { ok: false, error: 'You left the queue.' };
    }
    return { ok: true };
  }

  @SubscribeMessage('ranked:leave')
  leaveRanked(@ConnectedSocket() socket: RoomSocket): void {
    this.leaveQueue(socket.data.user.id);
  }

  @SubscribeMessage('solo:start')
  startSolo(@ConnectedSocket() socket: RoomSocket, @MessageBody() body: unknown): void {
    const parsed = parseSoloStart(body);
    if (!parsed.ok) return;
    const start = parsed.value;
    const played = this.gameSettings.known(start.settingsId, start.mode);
    if (!played || chosenOptionsError(played.settings, start) !== null) return;
    const { user } = socket.data;
    const settings = applyOptions(played.settings, start);
    const game = this.runningGames.start(user, start, settings);
    this.server.to(soloWatchers(user.id)).emit('watched:solo', game);
  }

  @SubscribeMessage('solo:progress')
  soloProgress(@ConnectedSocket() socket: RoomSocket, @MessageBody() body: unknown): void {
    const progress = parseSoloProgress(body);
    const { id } = socket.data.user;
    if (progress.ok && this.runningGames.progress(id, progress.value)) {
      this.server.to(soloWatchers(id)).emit('watched:progress', progress.value);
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
    await socket.join(matchWatchers(roomId));
    return { ok: true, snapshot, usernames: this.matches.usernames(roomId) };
  }

  @SubscribeMessage('watch:edit')
  editGame(@ConnectedSocket() socket: RoomSocket, @MessageBody() body: unknown): WatchEditResult {
    if (!isAdmin(socket.data.user)) return { ok: false, error: 'Only admins can edit games.' };
    const request = parseWatchEdit(body);
    if (!request.ok) return request;
    const { target, edit } = request.value;
    if (target.kind === 'solo') {
      if (!this.runningGames.get(target.playerId)) {
        return { ok: false, error: "They aren't playing right now." };
      }
      this.server.to(playerChannel(target.playerId)).emit('solo:edit', edit);
      return { ok: true };
    }
    const seated = this.matches.edit(target.roomId, target.seat, edit);
    if (!seated) return { ok: false, error: 'No game is on in this room right now.' };
    this.server.to(roomChannel(target.roomId)).emit('match:input', seated);
    this.server.to(matchWatchers(target.roomId)).emit('watched:input', seated);
    return { ok: true };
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
    const parsed = parsePlayerInput(input);
    const seated = room && parsed.ok ? this.matches.input(room.id, id, parsed.value) : null;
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
    this.roomTimers.stop(roomId);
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
    for (const channel of channels) await socket.leave(channel);
  }

  private startingGame(mode: LobbyMode): RoomGame {
    return { mode, settings: this.gameSettings.currentFor(lobbyGameMode(mode)).settings };
  }

  private startRound(roomId: string): void {
    const players = this.rooms.seriesPlayers(roomId);
    if (!players) return;
    const room = this.rooms.get(roomId);
    if (!room) return;
    const start = this.matches.start(roomId, players, roundSettings(room.game), room.season);
    this.server.to(roomChannel(roomId)).emit('match:start', start);
    this.server
      .to(matchWatchers(roomId))
      .emit('watched:match', start, this.matches.usernames(roomId));
    this.roomTimers.every(roomId, MATCH_TICK_MS, () => this.tick(roomId));
  }

  private startRoundIn(roomId: string, ms: number): void {
    this.roomTimers.after(roomId, ms, () => this.startRound(roomId));
  }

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
    this.roomTimers.stop(roomId);
    const room = this.rooms.finish(roomId);
    const playerIds = room?.series?.playerIds ?? [];
    if (room?.ranked && winner !== null && !this.matches.edited(roomId)) {
      this.settleRanked(roomId, playerIds, winner).catch((error: unknown) => {
        this.logger.error('Settling a ranked match failed', error);
        return this.matches.closeSeries(roomId, winner);
      });
    } else {
      void this.matches.closeSeries(roomId, winner);
    }
    if (room) this.broadcast(room);
    if (room?.ranked) this.broadcastQueue();
  }

  private async settleRanked(roomId: string, playerIds: string[], winner: number): Promise<void> {
    const winnerId = playerIds[winner];
    const loserId = playerIds.find((id) => id !== winnerId);
    if (winnerId === undefined || loserId === undefined) return;
    const [won, lost] = await this.ranked.settle(winnerId, loserId);
    const changes = playerIds.map((id) => (id === winnerId ? won.change : lost.change));
    await this.matches.closeSeries(roomId, winner, changes);
    this.server.to(playerChannel(winnerId)).emit('ranked:result', won);
    this.server.to(playerChannel(loserId)).emit('ranked:result', lost);
  }

  private async matchmake(): Promise<void> {
    const pairs = this.matchmaking.match(Date.now(), (id) => this.canStartRanked(id));
    for (const pair of pairs) await this.startRanked(pair);
    if (pairs.length > 0) this.broadcastQueue();
  }

  private async startRanked(players: Pair): Promise<void> {
    const found = await this.ranked
      .matchFound(players.map(({ id }) => id))
      .catch((error: unknown) => {
        this.logger.error('A ranked match could not start; both players stay queued', error);
        return null;
      });
    if (!found || !players.every(({ id }) => this.canStartRanked(id))) {
      this.matchmaking.release(players);
      return;
    }
    const season = this.gameSettings.currentFor('versus');
    const claimed = this.matchmaking.claim(players);
    if (!claimed) return;
    const room = this.rooms.createRanked(claimed, season);
    for (const { id } of players) {
      this.server.in(playerChannel(id)).socketsJoin(roomChannel(room.id));
      this.server.to(playerChannel(id)).emit('ranked:found', { ...found, roomId: room.id });
    }
    this.broadcast(room);
    this.startRoundIn(room.id, VS_SCREEN_MS);
  }

  private canStartRanked(playerId: string): boolean {
    return this.presence.isOnline(playerId) && this.rooms.roomFor(playerId) === null;
  }

  private leaveQueue(playerId: string): void {
    if (this.matchmaking.leave(playerId)) this.queueChanged(playerId);
  }

  private queueChanged(playerId: string): void {
    this.sendWaited(playerId);
    this.broadcastQueue();
  }

  private sendWaited(playerId: string): void {
    this.server.to(playerChannel(playerId)).emit('ranked:queue', this.waited(playerId));
  }

  private waited(playerId: string): Ms | null {
    return this.matchmaking.waited(playerId, Date.now());
  }

  private queueStatus(): RankedQueueStatus {
    return { queued: this.matchmaking.size, playing: this.rooms.playersInMatches(true) };
  }

  private broadcastQueue(): void {
    this.server.to(RANKED).emit('ranked:status', this.queueStatus());
  }

  private switchRoom(player: RoomPlayer, into: () => RoomResult): RoomResult {
    this.leaveQueue(player.id);
    this.leaveRoom(player.id);
    const result = into();
    if (result.ok) {
      this.server.in(playerChannel(player.id)).socketsJoin(roomChannel(result.room.id));
      this.broadcast(result.room);
      if (!player.isGuest) void this.showStanding(player.id);
    }
    return result;
  }

  private async showStanding(playerId: string): Promise<void> {
    const [standing, bests] = await Promise.all([
      this.orNull('rank', this.ranked.standing(playerId)),
      this.orNull('solo places', this.records.bests(playerId)),
    ]);
    const room = this.rooms.setStanding(playerId, {
      rank: standing && !standing.unranked ? standing.rank : null,
      places: {
        standard: standing?.globalPlace ?? null,
        sprint: bests?.sprint?.globalPlace ?? null,
        highscore: bests?.highscore?.globalPlace ?? null,
        survival: bests?.survival?.globalPlace ?? null,
      },
    });
    if (room) this.broadcast(room);
  }

  private async orNull<T>(what: string, loading: Promise<T>): Promise<T | null> {
    try {
      return await loading;
    } catch (error) {
      this.logger.error(`A player's ${what} didn't load`, error);
      return null;
    }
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
