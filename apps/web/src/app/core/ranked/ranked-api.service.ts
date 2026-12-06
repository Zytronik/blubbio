import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type {
  LeaderboardScope,
  RankedGame,
  RankedLeaderboardEntry,
  RankedStanding,
} from '@blubbio/shared';
import { firstValueFrom } from 'rxjs';
import { apiUrl } from '../api/api-url';

@Injectable({ providedIn: 'root' })
export class RankedApiService {
  private readonly http = inject(HttpClient);

  // Users only; a new player's before their first match
  standing(): Promise<RankedStanding> {
    return firstValueFrom(this.http.get<RankedStanding>(apiUrl('ranked/me')));
  }

  // Users only
  games(): Promise<RankedGame[]> {
    return firstValueFrom(this.http.get<RankedGame[]>(apiUrl('ranked/games')));
  }

  leaderboard(scope: LeaderboardScope): Promise<RankedLeaderboardEntry[]> {
    return firstValueFrom(
      this.http.get<RankedLeaderboardEntry[]>(apiUrl('ranked/leaderboard'), { params: { scope } }),
    );
  }
}
