import { Injectable, inject } from '@angular/core';
import type { SoloMode } from '@blubbio/shared';
import { AuthStore } from '../auth/auth.store';
import { GameSettingsApiService } from './game-settings-api.service';
import { GamesApiService } from './games-api.service';
import { loadGuestBests } from './guest-bests';

export interface SoloRecords {
  world: { result: number; username: string } | null;
  yours: { result: number; rank: number | null } | null;
}

@Injectable({ providedIn: 'root' })
export class SoloRecordsService {
  private readonly auth = inject(AuthStore);
  private readonly games = inject(GamesApiService);
  private readonly settings = inject(GameSettingsApiService);

  async load(mode: SoloMode, username: string): Promise<SoloRecords> {
    const seasons = await this.settings.seasons(mode);
    const season = seasons[0]?.id;
    if (season === undefined) return { world: null, yours: null };
    const { entries, you } = await this.games.leaderboard(mode, 'global', season);
    const world = entries[0] ?? null;
    if (this.auth.isGuest()) {
      const best = loadGuestBests(mode, season, seasons.at(-1)?.id ?? null)[0];
      return { world, yours: best ? { result: best.result, rank: null } : null };
    }
    return { world, yours: entries.find((entry) => entry.username === username) ?? you };
  }
}
