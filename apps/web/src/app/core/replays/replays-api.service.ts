import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { GameMode, GameReplay, ProfileGamesPage, ReplayFile } from '@blubbio/shared';
import { firstValueFrom } from 'rxjs';
import { apiUrl } from '../api/api-url';
import { decodeBase64Replay } from './replay-bytes';

export interface LoadedReplay {
  file: ReplayFile;
  // The board watched: the player whose game it is
  seat: number;
  // Null for a replay opened from a file
  gameId: string | null;
}

@Injectable({ providedIn: 'root' })
export class ReplaysApiService {
  private readonly http = inject(HttpClient);

  profileGames(
    username: string,
    { mode, season }: { mode: GameMode | null; season: number | null },
    before: string | null,
  ): Promise<ProfileGamesPage> {
    const params = {
      ...(mode ? { mode } : {}),
      ...(season === null ? {} : { season }),
      ...(before ? { before } : {}),
    };
    return firstValueFrom(
      this.http.get<ProfileGamesPage>(apiUrl(`profiles/${encodeURIComponent(username)}/games`), {
        params,
      }),
    );
  }

  async replay(gameId: string): Promise<LoadedReplay> {
    const { file, seat } = await firstValueFrom(
      this.http.get<GameReplay>(apiUrl(`games/${gameId}/replay`)),
    );
    const decoded = await decodeBase64Replay(file);
    if ('error' in decoded) throw new Error(decoded.error);
    return { file: decoded.file, seat, gameId };
  }
}
