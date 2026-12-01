import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { Account, ProfileImageKind } from '@blubbio/shared';
import { firstValueFrom } from 'rxjs';
import { apiUrl } from '../core/api-url';

/** The logged-in player's account; guests have none. */
@Injectable({ providedIn: 'root' })
export class AccountApiService {
  private readonly http = inject(HttpClient);

  get(): Promise<Account> {
    return firstValueFrom(this.http.get<Account>(apiUrl('users/me')));
  }

  setImage(kind: ProfileImageKind, file: File): Promise<Account> {
    const body = new FormData();
    body.append('file', file);
    return firstValueFrom(this.http.put<Account>(apiUrl(`users/me/${kind}`), body));
  }

  removeImage(kind: ProfileImageKind): Promise<Account> {
    return firstValueFrom(this.http.delete<Account>(apiUrl(`users/me/${kind}`)));
  }
}
