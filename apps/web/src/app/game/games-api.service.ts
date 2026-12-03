import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { GameRecord, GameSubmission, SprintLeaderboard } from '@blubbio/shared';
import { firstValueFrom } from 'rxjs';
import { apiUrl } from '../core/api-url';

/** Finished games and leaderboards. Only registered players' games are recorded. */
@Injectable({ providedIn: 'root' })
export class GamesApiService {
  private readonly http = inject(HttpClient);

  submit(submission: GameSubmission): Promise<GameRecord> {
    return firstValueFrom(this.http.post<GameRecord>(apiUrl('games'), submission));
  }

  sprintLeaderboard(): Promise<SprintLeaderboard> {
    return firstValueFrom(this.http.get<SprintLeaderboard>(apiUrl('sprint/leaderboard')));
  }
}
