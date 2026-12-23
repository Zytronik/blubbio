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
import { promptDismissed, usePasskey } from './passkey-prompt';

type AuthStatus = 'unknown' | 'authenticated' | 'anonymous';

export type PasskeySignIn = 'signed-in' | 'refused' | 'no-answer';

interface AuthState {
  user: SessionUser | null;
  accessToken: string | null;
  status: AuthStatus;
  pending: boolean;
}

const initialState: AuthState = {
  user: null,
  accessToken: null,
  status: 'unknown',
  pending: false,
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
          pending: false,
        });
      };

      const clearSession = (): void => {
        clearGuestSession();
        patchState(store, { user: null, accessToken: null, status: 'anonymous', pending: false });
      };

      const expire = (): void => {
        const wasPlaying = store.status() === 'authenticated';
        clearSession();
        if (!wasPlaying) return;
        toasts.error('Your session has expired. Please log in again.');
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
            () => {
              expire();
              return null;
            },
          )
          .finally(() => {
            refreshing = null;
          });
        return refreshing;
      };

      const start = async (call: () => Promise<AuthSession>): Promise<boolean> => {
        patchState(store, { pending: true });
        try {
          applySession(await call());
          return true;
        } catch (error: unknown) {
          patchState(store, { pending: false });
          toasts.error(errorMessage(error));
          return false;
        }
      };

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
          start(() => api.register(request)),
        login: (credentials: LoginRequest): Promise<boolean> => start(() => api.login(credentials)),
        async signInWithPasskey(autofill: boolean, stopped: AbortSignal): Promise<PasskeySignIn> {
          let answer: PasskeySignInRequest;
          try {
            const { token, options } = await api.passkeySignInOptions();
            stopped.throwIfAborted();
            answer = { token, response: await usePasskey(options, autofill) };
          } catch (error: unknown) {
            if (!promptDismissed(error)) toasts.error(errorMessage(error));
            return 'no-answer';
          }
          return (await start(() => api.passkeyLogin(answer))) ? 'signed-in' : 'refused';
        },
        playAsGuest: (request: GuestRequest): Promise<boolean> => start(() => api.guest(request)),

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
