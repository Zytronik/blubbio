import {
  HttpErrorResponse,
  HttpResponse,
  provideHttpClient,
  withInterceptors,
  type HttpInterceptorFn,
} from '@angular/common/http';
import { inject, provideAppInitializer } from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import {
  DEFAULT_SETTINGS,
  type MatchClientEvents,
  type Role,
  type RankedClientEvents,
  type RoomClientEvents,
  type WatchClientEvents,
} from '@blubbio/shared';
import { applicationConfig } from '@storybook/angular-vite';
import { NEVER, of, throwError } from 'rxjs';
import { apiUrl } from '../app/core/api/api-url';
import { AuthStore } from '../app/core/auth/auth.store';
import { SocketService } from '../app/core/rooms/socket.service';
import { NO_FRIENDS, SESSIONS, SPRINT_MODE_SETTINGS, SPRINT_SEASONS } from './sample-data';

// An answer that never comes: the loading state.
export const PENDING = Symbol('pending');

export class ApiError {
  constructor(
    readonly status: number,
    readonly message: string,
  ) {}
}

// Answers by `METHOD path` (`GET profiles/Zytronik`), or with the query
// (`GET solo/sprint/leaderboard?scope=national`) where it matters.
type FakeApi = Record<string, unknown>;

type ClientEvent = keyof (RoomClientEvents &
  MatchClientEvents &
  WatchClientEvents &
  RankedClientEvents);

type FakeSocket = Partial<Record<ClientEvent, unknown>>;

interface StoryApp {
  // Logged in as this before the story renders; `null` for no session.
  session?: Role | null;
  api?: FakeApi;
  // The acks of the room and match events; an event without one never answers.
  socket?: FakeSocket;
  // Runs in the app's injection context before it renders.
  init?: () => void;
}

function fakeApi(answers: FakeApi): HttpInterceptorFn {
  return (request) => {
    const key = `${request.method} ${request.url.slice(apiUrl('').length)}`;
    const query = request.params.toString();
    const answer = answers[`${key}?${query}`] ?? answers[key];
    if (answer === PENDING) return NEVER;
    if (answer === undefined || answer instanceof ApiError) {
      const { status, message } = answer ?? new ApiError(404, `No story answer for ${key}.`);
      const error = new HttpErrorResponse({ status, error: { message }, url: request.url });
      return throwError(() => error);
    }
    return of(new HttpResponse({ status: 200, body: answer, url: request.url }));
  };
}

function fakeSocket(acks: FakeSocket): SocketService {
  const emitWithAck = (event: ClientEvent): Promise<unknown> =>
    event in acks ? Promise.resolve(acks[event]) : new Promise<never>(() => undefined);
  const socket = {
    connected: true,
    on: (): void => undefined,
    off: (): void => undefined,
    emit: (): void => undefined,
    connect: (): void => undefined,
    disconnect: (): void => undefined,
    timeout: (): { emitWithAck: typeof emitWithAck } => ({ emitWithAck }),
  };
  return { socket } as unknown as SocketService;
}

// The app around a story that needs the API, a session or the router: every request is
// answered here, never by the network.
export function storyApp({
  session = 'user',
  api = {},
  socket = {},
  init,
}: StoryApp = {}): ReturnType<typeof applicationConfig> {
  const answers: FakeApi = {
    'POST auth/login': session === null ? undefined : SESSIONS[session],
    'POST auth/logout': {},
    'GET users/me/settings': DEFAULT_SETTINGS,
    'PUT users/me/settings': DEFAULT_SETTINGS,
    'GET game-settings/sprint/standard': SPRINT_MODE_SETTINGS,
    'GET solo/sprint/seasons': SPRINT_SEASONS,
    'GET friends': NO_FRIENDS,
    ...api,
  };
  return applicationConfig({
    providers: [
      provideRouter([{ path: '**', children: [] }], withComponentInputBinding()),
      provideHttpClient(withInterceptors([fakeApi(answers)])),
      { provide: SocketService, useValue: fakeSocket(socket) },
      provideAppInitializer(async (): Promise<void> => {
        init?.();
        const auth = inject(AuthStore);
        if (session !== null) await auth.login({ username: '', password: '' });
      }),
    ],
  });
}
