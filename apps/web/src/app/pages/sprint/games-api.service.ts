import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type {
  GameRecord,
  GameSubmission,
  LeaderboardScope,
  SprintLeaderboard,
  SprintSeason,
} from '@blubbio/shared';
import { firstValueFrom } from 'rxjs';
import { apiUrl } from '../../core/api/api-url';

@Injectable({ providedIn: 'root' })
export class GamesApiService {
  private readonly http = inject(HttpClient);

  submit(submission: GameSubmission): Promise<GameRecord> {
    return firstValueFrom(this.http.post<GameRecord>(apiUrl('games'), submission));
  }

  sprintSeasons(): Promise<SprintSeason[]> {
    return firstValueFrom(this.http.get<SprintSeason[]>(apiUrl('sprint/seasons')));
  }

  sprintLeaderboard(scope: LeaderboardScope, season: number): Promise<SprintLeaderboard> {
    return firstValueFrom(
      this.http.get<SprintLeaderboard>(apiUrl('sprint/leaderboard'), {
        params: { scope, season },
      }),
    );
  }

  mySprints(season: number): Promise<SprintLeaderboard> {
    return firstValueFrom(
      this.http.get<SprintLeaderboard>(apiUrl('sprint/mine'), { params: { season } }),
    );
  }
}
