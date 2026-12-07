import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { type IsoTime, type PlayerActivity, type SessionUser, isRegistered } from '@blubbio/shared';
import { Repository } from 'typeorm';
import { UserEntity } from '../users/user.entity';
import { RoomsService } from './rooms.service';
import { RunningGamesService } from './running-games.service';

const AWAY_MS = 30_000;

@Injectable()
export class PresenceService {
  private readonly tabs = new Map<string, number>();
  private readonly recentlyLeft = new Map<string, ReturnType<typeof setTimeout>>();
  private readonly logger = new Logger(PresenceService.name);

  constructor(
    private readonly rooms: RoomsService,
    private readonly runningGames: RunningGamesService,
    @InjectRepository(UserEntity)
    private readonly users: Repository<UserEntity>,
  ) {}

  seen(player: SessionUser): void {
    if (!isRegistered(player)) return;
    this.users.update(player.id, { lastOnlineAt: new Date() }).catch((error: unknown) => {
      this.logger.warn(`Couldn't keep when ${player.username} was last online: ${String(error)}`);
    });
  }

  connected(playerId: string): boolean {
    const tabs = this.tabs.get(playerId) ?? 0;
    this.tabs.set(playerId, tabs + 1);
    const back = this.recentlyLeft.has(playerId);
    clearTimeout(this.recentlyLeft.get(playerId));
    this.recentlyLeft.delete(playerId);
    return tabs === 0 && !back;
  }

  disconnected(playerId: string): void {
    const left = (this.tabs.get(playerId) ?? 1) - 1;
    if (left > 0) this.tabs.set(playerId, left);
    else {
      this.tabs.delete(playerId);
      this.recentlyLeft.set(
        playerId,
        setTimeout(() => this.recentlyLeft.delete(playerId), AWAY_MS),
      );
    }
  }

  isOnline(playerId: string): boolean {
    return this.tabs.has(playerId);
  }

  onlineCount(): number {
    return this.tabs.size;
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
