import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { PlayerSettings } from '@blubbio/shared';
import { firstValueFrom } from 'rxjs';
import { apiUrl } from '../core/api-url';

/** A registered player's settings; guests keep theirs in the browser (`guest-settings.ts`). */
@Injectable({ providedIn: 'root' })
export class SettingsApiService {
  private readonly http = inject(HttpClient);
  private readonly url = apiUrl('users/me/settings');

  get(): Promise<PlayerSettings> {
    return firstValueFrom(this.http.get<PlayerSettings>(this.url));
  }

  save(settings: PlayerSettings): Promise<PlayerSettings> {
    return firstValueFrom(this.http.put<PlayerSettings>(this.url, settings));
  }
}
