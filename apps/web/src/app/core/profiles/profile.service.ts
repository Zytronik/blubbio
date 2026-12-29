import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import {
  usernameKey,
  type ProfileRecords,
  type ProfileStats,
  type PublicProfile,
  type SoloMode,
  type SoloStats,
} from '@blubbio/shared';
import { firstValueFrom } from 'rxjs';
import { apiUrl } from '../api/api-url';

@Injectable({ providedIn: 'root' })
export class ProfileService {
  private readonly http = inject(HttpClient);
  private readonly cache = new Map<string, Promise<PublicProfile | null>>();
  readonly version = signal(0);

  get(username: string): Promise<PublicProfile | null> {
    const key = usernameKey(username);
    let profile = this.cache.get(key);
    if (!profile) {
      profile = this.fetch<PublicProfile>(username);
      this.cache.set(key, profile);
      void profile.catch(() => this.cache.delete(key));
    }
    return profile;
  }

  forget(username: string): void {
    this.cache.delete(usernameKey(username));
    this.version.update((version) => version + 1);
  }

  records(username: string): Promise<ProfileRecords | null> {
    return this.fetch<ProfileRecords>(username, '/records');
  }

  stats(username: string): Promise<ProfileStats | null> {
    return this.fetch<ProfileStats>(username, '/stats');
  }

  async seasonStats(username: string, mode: SoloMode, season: number): Promise<SoloStats> {
    return firstValueFrom(
      this.http.get<SoloStats>(apiUrl(`profiles/${encodeURIComponent(username)}/stats/${mode}`), {
        params: { season },
      }),
    );
  }

  private async fetch<T>(username: string, part = ''): Promise<T | null> {
    try {
      return await firstValueFrom(
        this.http.get<T>(apiUrl(`profiles/${encodeURIComponent(username)}${part}`)),
      );
    } catch (error: unknown) {
      if (error instanceof HttpErrorResponse && error.status === 404) return null;
      throw error;
    }
  }
}
