import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { LeaderboardScope, RankedLeaderboardEntry, OwnRankedStanding } from '@blubbio/shared';
import { firstValueFrom } from 'rxjs';
import { apiUrl } from '../api/api-url';

@Injectable({ providedIn: 'root' })
export class RankedApiService {
  private readonly http = inject(HttpClient);

  standing(): Promise<OwnRankedStanding> {
    return firstValueFrom(this.http.get<OwnRankedStanding>(apiUrl('ranked/me')));
  }

  leaderboard(scope: LeaderboardScope): Promise<RankedLeaderboardEntry[]> {
    return firstValueFrom(
      this.http.get<RankedLeaderboardEntry[]>(apiUrl('ranked/leaderboard'), { params: { scope } }),
    );
  }
}
