import { computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import type {
  AuthSession,
  GuestRequest,
  LoginRequest,
  RegisterRequest,
  SessionUser,
} from '@blubbio/shared';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { errorMessage } from '../core/error-message';
import { ToastStore } from '../layout/toast.store';
import { AuthApiService } from './auth-api.service';
import { clearGuestSession, loadGuestSession, saveGuestSession } from './guest-session';

/** `unknown` until the first page asks: a guest from this tab, or a user's refresh cookie. */
type AuthStatus = 'unknown' | 'authenticated' | 'anonymous';

interface AuthState {
  user: SessionUser | null;
  /** Kept in memory (a guest's also in `sessionStorage`); a user's refresh token is a cookie. */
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
  withComputed(({ status, user }) => ({
    isAuthenticated: computed(() => status() === 'authenticated'),
    isGuest: computed(() => user()?.role === 'guest'),
  })),
  withMethods(
    (
      store,
      api = inject(AuthApiService),
      toasts = inject(ToastStore),
      router = inject(Router),
    ) => {
      let refreshing: Promise<string | null> | null = null;

      const applySession = (session: AuthSession): void => {
        if (session.user.role === 'guest') saveGuestSession(session);
        else clearGuestSession();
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

      /** A session that ran out while playing: say so and go back to the start. */
      const expire = (): void => {
        const wasPlaying = store.status() === 'authenticated';
        clearSession();
        if (!wasPlaying) return;
        toasts.error('Your session has expired. Please log in again.');
        void router.navigateByUrl('/welcome');
      };

      /**
       * A user's new access token from the refresh cookie. Concurrent callers share one request,
       * since each refresh rotates the cookie. A guest can't refresh: their session is over.
       */
      const refresh = (): Promise<string | null> => {
        if (store.user()?.role === 'guest') {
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

      /** Runs a call that starts a session; on failure the message shows as a toast. */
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

        /** Once, before the first page: this tab's guest, or a user's refresh cookie. */
        async ensureSession(): Promise<boolean> {
          if (store.status() === 'unknown') {
            const guest = loadGuestSession();
            if (guest) applySession(guest);
            else await refresh();
          }
          return store.isAuthenticated();
        },

        register: (request: RegisterRequest): Promise<boolean> => start(() => api.register(request)),
        login: (credentials: LoginRequest): Promise<boolean> => start(() => api.login(credentials)),
        playAsGuest: (request: GuestRequest): Promise<boolean> => start(() => api.guest(request)),

        async logout(): Promise<void> {
          if (store.user()?.role === 'user') {
            try {
              await api.logout();
            } catch {
              // The session ends locally either way; the server one expires on its own.
            }
          }
          clearSession();
        },
      };
    },
  ),
);
