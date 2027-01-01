import { HttpErrorResponse } from '@angular/common/http';
import { computed, inject, type Signal } from '@angular/core';
import { Router } from '@angular/router';
import {
  isAdmin,
  isRegistered,
  type AuthSession,
  type GuestRequest,
  type LoginRequest,
  type PasskeySignInRequest,
  type RegisterRequest,
  type SessionUser,
} from '@blubbio/shared';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { errorMessage } from '../api/error-message';
import { ToastStore } from '../toasts/toast.store';
import { AuthApiService } from './auth-api.service';
import { clearGuestSession, loadGuestSession, saveGuestSession } from './guest-session';
import { PASSKEY_FAILED, usePasskey } from './passkey-prompt';

type AuthStatus = 'unknown' | 'authenticated' | 'anonymous';

export type SignInWay = 'login' | 'register' | 'passkey' | 'guest';

export type PasskeySignIn = 'signed-in' | 'refused' | 'no-answer';

interface AuthState {
  user: SessionUser | null;
  accessToken: string | null;
  status: AuthStatus;
  signingIn: SignInWay | null;
}

const initialState: AuthState = {
  user: null,
  accessToken: null,
  status: 'unknown',
  signingIn: null,
};

export const AuthStore = signalStore(
  { providedIn: 'root' },
  withState<AuthState>(initialState),
  withComputed(({ status, user }) => {
    const userIs = (check: (current: SessionUser) => boolean): Signal<boolean> =>
      computed(() => {
        const current = user();
        return current !== null && check(current);
      });
    return {
      playerId: computed(() => user()?.id ?? null),
      isAuthenticated: computed(() => status() === 'authenticated'),
      isGuest: userIs((current) => !isRegistered(current)),
      hasAccount: userIs(isRegistered),
      isAdmin: userIs(isAdmin),
    };
  }),
  withMethods(
    (store, api = inject(AuthApiService), toasts = inject(ToastStore), router = inject(Router)) => {
      let refreshing: Promise<string | null> | null = null;

      const applySession = (session: AuthSession): void => {
        if (isRegistered(session.user)) clearGuestSession();
        else saveGuestSession(session);
        patchState(store, {
          user: session.user,
          accessToken: session.accessToken,
          status: 'authenticated',
        });
      };

      const clearSession = (): void => {
        clearGuestSession();
        patchState(store, { user: null, accessToken: null, status: 'anonymous' });
      };

      const expire = (): void => {
        const wasPlaying = store.status() === 'authenticated';
        clearSession();
        if (!wasPlaying) return;
        toasts.error({ title: 'Your session has expired', text: 'Please log in again.' });
        void router.navigateByUrl('/welcome');
      };

      const refresh = (): Promise<string | null> => {
        if (store.isGuest()) {
          expire();
          return Promise.resolve(null);
        }
        refreshing ??= api
          .refresh()
          .then(
            (session) => {
              applySession(session);
              return session.accessToken;
            },
            (error: unknown) => {
              const refused = error instanceof HttpErrorResponse && error.status === 401;
              if (refused || store.status() !== 'unknown') expire();
              return null;
            },
          )
          .finally(() => {
            refreshing = null;
          });
        return refreshing;
      };

      const start = (
        way: SignInWay,
        call: () => Promise<AuthSession>,
        failed: string,
      ): Promise<boolean> =>
        toasts.attempt(
          (on) => patchState(store, { signingIn: on ? way : null }),
          async () => applySession(await call()),
          failed,
        );

      return {
        refresh,

        async ensureSession(): Promise<boolean> {
          if (store.status() === 'unknown') {
            const guest = loadGuestSession();
            if (guest) applySession(guest);
            else await refresh();
          }
          return store.isAuthenticated();
        },

        register: (request: RegisterRequest): Promise<boolean> =>
          start('register', () => api.register(request), "Your account couldn't be made"),
        login: (credentials: LoginRequest): Promise<boolean> =>
          start('login', () => api.login(credentials), "You couldn't be logged in"),
        async signInWithPasskey(autofill: boolean, stopped: AbortSignal): Promise<PasskeySignIn> {
          let answer: PasskeySignInRequest;
          let failed = "Passkeys couldn't load";
          try {
            const { token, options } = await api.passkeySignInOptions();
            if (stopped.aborted) return 'no-answer';
            failed = PASSKEY_FAILED;
            const response = await usePasskey(options, autofill);
            if (response === null) return 'no-answer';
            answer = { token, response };
          } catch (error: unknown) {
            if (!autofill) toasts.error({ title: failed, text: errorMessage(error) });
            return 'no-answer';
          }
          return (await start('passkey', () => api.passkeyLogin(answer), PASSKEY_FAILED))
            ? 'signed-in'
            : 'refused';
        },
        playAsGuest: (request: GuestRequest): Promise<boolean> =>
          start('guest', () => api.guest(request), "You couldn't play as a guest"),

        async logout(): Promise<void> {
          if (store.hasAccount()) {
            try {
              await api.logout();
            } catch {}
          }
          clearSession();
        },
      };
    },
  ),
);
