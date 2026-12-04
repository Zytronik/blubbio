import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { usernameKey, type PublicProfile } from '@blubbio/shared';
import { firstValueFrom } from 'rxjs';
import { apiUrl } from '../api/api-url';

@Injectable({ providedIn: 'root' })
export class ProfileService {
  private readonly http = inject(HttpClient);
  private readonly cache = new Map<string, Promise<PublicProfile | null>>();
  // Goes up when a profile changed, for views that show it to load it again.
  readonly version = signal(0);

  get(username: string): Promise<PublicProfile | null> {
    const key = usernameKey(username);
    let profile = this.cache.get(key);
    if (!profile) {
      profile = this.fetch(username);
      this.cache.set(key, profile);
      // A failed request is tried again next time.
      void profile.catch(() => this.cache.delete(key));
    }
    return profile;
  }

  forget(username: string): void {
    this.cache.delete(usernameKey(username));
    this.version.update((version) => version + 1);
  }

  private async fetch(username: string): Promise<PublicProfile | null> {
    try {
      return await firstValueFrom(
        this.http.get<PublicProfile>(apiUrl(`profiles/${encodeURIComponent(username)}`)),
      );
    } catch (error: unknown) {
      if (error instanceof HttpErrorResponse && error.status === 404) return null;
      throw error;
    }
  }
}
