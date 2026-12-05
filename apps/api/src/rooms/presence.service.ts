import { Injectable } from '@nestjs/common';
import type { PlayerActivity } from '@blubbio/shared';
import { RoomsService } from './rooms.service';
import { RunningGamesService } from './running-games.service';

// Who has the site open (one socket per tab) and what they're doing; in memory like the rooms.
@Injectable()
export class PresenceService {
  private readonly tabs = new Map<string, number>();

  constructor(
    private readonly rooms: RoomsService,
    private readonly runningGames: RunningGamesService,
  ) {}

  connected(playerId: string): void {
    this.tabs.set(playerId, (this.tabs.get(playerId) ?? 0) + 1);
  }

  disconnected(playerId: string): void {
    const left = (this.tabs.get(playerId) ?? 1) - 1;
    if (left > 0) this.tabs.set(playerId, left);
    else this.tabs.delete(playerId);
  }

  onlineCount(): number {
    return this.tabs.size;
  }

  playingCount(): number {
    return this.runningGames.all().length + this.rooms.playersInMatches();
  }

  activity(playerId: string): PlayerActivity {
    if (!this.tabs.has(playerId)) return { kind: 'offline' };
    const room = this.rooms.roomFor(playerId);
    if (room) {
      const playing =
        room.status === 'playing' &&
        (room.players.find((player) => player.id === playerId)?.playing ?? false);
      return { kind: 'room', roomId: room.id, roomName: room.settings.name, playing };
    }
    const mode = this.runningGames.modeOf(playerId);
    return mode ? { kind: 'solo', mode } : { kind: 'menus' };
  }
}
