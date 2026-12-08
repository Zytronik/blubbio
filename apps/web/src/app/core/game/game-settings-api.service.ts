import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { GameMode, ModeSettings, Season, SoloMode } from '@blubbio/shared';
import { firstValueFrom } from 'rxjs';
import { apiUrl } from '../api/api-url';

@Injectable({ providedIn: 'root' })
export class GameSettingsApiService {
  private readonly http = inject(HttpClient);

  current(mode: GameMode): Promise<ModeSettings> {
    return firstValueFrom(this.http.get<ModeSettings>(apiUrl(`game-settings/${mode}`)));
  }

  seasons(mode: SoloMode): Promise<Season[]> {
    return firstValueFrom(this.http.get<Season[]>(apiUrl(`solo/${mode}/seasons`)));
  }
}
