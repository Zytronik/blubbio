import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type {
  AuthSession,
  GuestRequest,
  LoginRequest,
  PasskeySignInOptions,
  PasskeySignInRequest,
  PasswordResetCheck,
  PasswordResetRequest,
  RegisterRequest,
  UsernameAvailability,
  UsernameAvailabilityQuery,
} from '@blubbio/shared';
import { firstValueFrom } from 'rxjs';
import { apiUrl } from '../api/api-url';

@Injectable({ providedIn: 'root' })
export class AuthApiService {
  private readonly http = inject(HttpClient);

  register(request: RegisterRequest): Promise<AuthSession> {
    return this.post<AuthSession>('auth/register', request);
  }

  login(credentials: LoginRequest): Promise<AuthSession> {
    return this.post<AuthSession>('auth/login', credentials);
  }

  passkeySignInOptions(): Promise<PasskeySignInOptions> {
    return this.post<PasskeySignInOptions>('auth/passkeys/options', null);
  }

  passkeyLogin(request: PasskeySignInRequest): Promise<AuthSession> {
    return this.post<AuthSession>('auth/passkeys/login', request);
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
