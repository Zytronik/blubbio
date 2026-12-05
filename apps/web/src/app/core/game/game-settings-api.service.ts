import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { GameMode, ModeSettings, Season, SoloMode, Variant } from '@blubbio/shared';
import { firstValueFrom } from 'rxjs';
import { apiUrl } from '../api/api-url';

// The settings a new game plays with (admins change them, so every game start asks) and the
// seasons they make.
@Injectable({ providedIn: 'root' })
export class GameSettingsApiService {
  private readonly http = inject(HttpClient);

  current(mode: GameMode, variant: Variant): Promise<ModeSettings> {
    return firstValueFrom(this.http.get<ModeSettings>(apiUrl(`game-settings/${mode}/${variant}`)));
  }

  // Newest first
  seasons(mode: SoloMode, variant: Variant): Promise<Season[]> {
    return firstValueFrom(
      this.http.get<Season[]>(apiUrl(`solo/${mode}/seasons`), { params: { variant } }),
    );
  }
}
