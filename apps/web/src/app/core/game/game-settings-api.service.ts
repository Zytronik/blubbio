import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { GameMode, ModeSettings } from '@blubbio/shared';
import { firstValueFrom } from 'rxjs';
import { apiUrl } from '../api/api-url';

// The settings a new game plays with; admins change them, so every game start asks.
@Injectable({ providedIn: 'root' })
export class GameSettingsApiService {
  private readonly http = inject(HttpClient);

  current(mode: GameMode): Promise<ModeSettings> {
    return firstValueFrom(this.http.get<ModeSettings>(apiUrl(`game-settings/${mode}`)));
  }
}
