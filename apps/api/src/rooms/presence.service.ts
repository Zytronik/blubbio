import { Injectable, Logger, type OnModuleDestroy } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { type IsoTime, type PlayerActivity, type SessionUser, isRegistered } from '@blubbio/shared';
import { Repository } from 'typeorm';
import { KeyedTimers } from '../common/keyed-timers';
import { UserEntity } from '../users/user.entity';
import { RoomsService } from './rooms.service';
import { RunningGamesService } from './running-games.service';

const AWAY_MS = 30_000;

@Injectable()
export class PresenceService implements OnModuleDestroy {
  private readonly connections = new Map<string, { player: SessionUser; tabs: number }>();
  private readonly recentlyLeft = new KeyedTimers();
  private readonly logger = new Logger(PresenceService.name);

  constructor(
    private readonly rooms: RoomsService,
    private readonly runningGames: RunningGamesService,
    @InjectRepository(UserEntity)
    private readonly users: Repository<UserEntity>,
  ) {}

  onModuleDestroy(): void {
    this.recentlyLeft.stopAll();
  }

  seen(player: SessionUser): void {
    if (!isRegistered(player)) return;
    this.users.update(player.id, { lastOnlineAt: new Date() }).catch((error: unknown) => {
      this.logger.warn(`Couldn't keep when ${player.username} was last online: ${String(error)}`);
    });
  }

  connected(player: SessionUser): boolean {
    const playerId = player.id;
    const tabs = this.connections.get(playerId)?.tabs ?? 0;
    this.connections.set(playerId, { player, tabs: tabs + 1 });
    const back = this.recentlyLeft.has(playerId);
    this.recentlyLeft.stop(playerId);
    return tabs === 0 && !back;
  }

  disconnected(playerId: string): void {
    const open = this.connections.get(playerId);
    if (open && open.tabs > 1) this.connections.set(playerId, { ...open, tabs: open.tabs - 1 });
    else {
      this.connections.delete(playerId);
      this.recentlyLeft.after(playerId, AWAY_MS, () => {});
    }
  }

  isOnline(playerId: string): boolean {
    return this.connections.has(playerId);
  }

  online(): SessionUser[] {
    return [...this.connections.values()].map(({ player }) => player);
  }

  playingCount(): number {
    return this.runningGames.all().length + this.rooms.playersInMatches();
  }

  activity(playerId: string, lastOnline: IsoTime | null): PlayerActivity {
    if (!this.isOnline(playerId)) return { kind: 'offline', lastOnline };
    const room = this.rooms.roomFor(playerId);
    if (room) {
      const playing =
        room.status === 'playing' &&
        (room.players.find((player) => player.id === playerId)?.playing ?? false);
      const { name, isPrivate } = room.settings;
      return { kind: 'room', roomId: isPrivate ? null : room.id, roomName: name, playing };
    }
    const mode = this.runningGames.modeOf(playerId);
    return mode ? { kind: 'solo', mode } : { kind: 'menus' };
  }
}
