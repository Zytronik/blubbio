import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type {
  GameRecord,
  GameSubmission,
  LeaderboardScope,
  SoloLeaderboard,
  SoloMode,
} from '@blubbio/shared';
import { firstValueFrom } from 'rxjs';
import { apiUrl } from '../api/api-url';

@Injectable({ providedIn: 'root' })
export class GamesApiService {
  private readonly http = inject(HttpClient);

  submit(submission: GameSubmission): Promise<GameRecord> {
    return firstValueFrom(this.http.post<GameRecord>(apiUrl('games'), submission));
  }

  // A season is one variant's, so it's all a leaderboard needs.
  leaderboard(mode: SoloMode, scope: LeaderboardScope, season: number): Promise<SoloLeaderboard> {
    return firstValueFrom(
      this.http.get<SoloLeaderboard>(apiUrl(`solo/${mode}/leaderboard`), {
        params: { scope, season },
      }),
    );
  }

  mine(mode: SoloMode, season: number): Promise<SoloLeaderboard> {
    return firstValueFrom(
      this.http.get<SoloLeaderboard>(apiUrl(`solo/${mode}/mine`), { params: { season } }),
    );
  }
}
