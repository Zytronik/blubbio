import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { AdminRoom, RunningGame } from '@blubbio/shared';
import { firstValueFrom } from 'rxjs';
import { apiUrl } from '../api/api-url';

@Injectable({ providedIn: 'root' })
export class AdminApiService {
  private readonly http = inject(HttpClient);

  rooms(): Promise<AdminRoom[]> {
    return firstValueFrom(this.http.get<AdminRoom[]>(apiUrl('admin/rooms')));
  }

  runningGames(): Promise<RunningGame[]> {
    return firstValueFrom(this.http.get<RunningGame[]>(apiUrl('admin/games')));
  }
}
