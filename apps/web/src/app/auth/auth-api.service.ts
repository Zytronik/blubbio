import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type {
  AuthSession,
  GuestRequest,
  LoginRequest,
  PasswordResetCheck,
  PasswordResetRequest,
  RegisterRequest,
  UsernameAvailability,
  UsernameAvailabilityQuery,
} from '@blubbio/shared';
import { firstValueFrom } from 'rxjs';
import { apiUrl } from '../core/api-url';

/**
 * `withCredentials` on the session calls, so the refresh token cookie is sent and stored: the API
 * runs on its own origin (`api.blubb.io`).
 */
@Injectable({ providedIn: 'root' })
export class AuthApiService {
  private readonly http = inject(HttpClient);

  register(request: RegisterRequest): Promise<AuthSession> {
    return this.post<AuthSession>('auth/register', request);
  }

  login(credentials: LoginRequest): Promise<AuthSession> {
    return this.post<AuthSession>('auth/login', credentials);
  }

  guest(request: GuestRequest): Promise<AuthSession> {
    return this.post<AuthSession>('auth/guest', request);
  }

  refresh(): Promise<AuthSession> {
    return this.post<AuthSession>('auth/refresh', null);
  }

  async logout(): Promise<void> {
    await this.post<unknown>('auth/logout', null);
  }

  usernameAvailability(query: UsernameAvailabilityQuery): Promise<UsernameAvailability> {
    return firstValueFrom(
      this.http.get<UsernameAvailability>(apiUrl('users/username-available'), {
        params: { username: query.username },
      }),
    );
  }

  checkPasswordReset(token: string): Promise<PasswordResetCheck> {
    return this.post<PasswordResetCheck>('auth/password-reset/check', { token });
  }

  async resetPassword(request: PasswordResetRequest): Promise<void> {
    await this.post<unknown>('auth/password-reset', request);
  }

  private post<T>(path: string, body: unknown): Promise<T> {
    return firstValueFrom(this.http.post<T>(apiUrl(path), body, { withCredentials: true }));
  }
}
