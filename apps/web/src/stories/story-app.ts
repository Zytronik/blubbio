import {
  HttpErrorResponse,
  HttpResponse,
  provideHttpClient,
  withInterceptors,
  type HttpInterceptorFn,
} from '@angular/common/http';
import {
  InjectionToken,
  Injector,
  inject,
  provideAppInitializer,
  runInInjectionContext,
} from '@angular/core';
import {
  provideRouter,
  withComponentInputBinding,
  withNavigationErrorHandler,
} from '@angular/router';
import { recoverFromMissingPage } from '../app/core/navigation/page-not-loaded';
import {
  DEFAULT_SETTINGS,
  type AuthSession,
  type MatchClientEvents,
  type MatchServerEvents,
  type Role,
  type RankedClientEvents,
  type RankedServerEvents,
  type RoomClientEvents,
  type RoomServerEvents,
  type SocialServerEvents,
  type WatchClientEvents,
} from '@blubbio/shared';
import { applicationConfig } from '@storybook/angular-vite';
import { NEVER, from, map, of, throwError } from 'rxjs';
import { apiUrl } from '../app/core/api/api-url';
import { AuthStore } from '../app/core/auth/auth.store';
import { SocketService } from '../app/core/rooms/socket.service';
import {
  HIGHSCORE_MODE_SETTINGS,
  NO_FRIENDS,
  NO_NOTICES,
  SESSIONS,
  SPRINT_MODE_SETTINGS,
  SPRINT_SEASONS,
} from './sample-data';

export const PENDING = Symbol('pending');

const STORY_APPS = new InjectionToken<readonly true[]>('storyApp() decorators');

export class ApiError {
  constructor(
    readonly status: number,
    readonly message: string,
  ) {}
}

type FakeApi = Record<string, unknown>;

type ClientEvent = keyof (RoomClientEvents &
  MatchClientEvents &
  WatchClientEvents &
  RankedClientEvents);

type FakeSocket = Partial<Record<ClientEvent, unknown>>;
type ServerEvents = RoomServerEvents &
  SocialServerEvents &
  MatchServerEvents &
  RankedServerEvents & { connect: () => void };
type FakeEvents = { [E in keyof ServerEvents]?: Parameters<ServerEvents[E]>[0] };
type Listener = (payload: unknown) => void;

let listening = new Map<string, Listener[]>();

export function serverSends<E extends keyof ServerEvents>(
  event: E,
  ...[payload]: Parameters<ServerEvents[E]>
): void {
  for (const listener of listening.get(event) ?? []) listener(payload);
}

interface StoryApp {
  session?: Role | AuthSession | null;
  api?: FakeApi;
  socket?: FakeSocket;
  events?: FakeEvents;
  init?: () => void | Promise<void>;
}

function fakeApi(answers: FakeApi): HttpInterceptorFn {
  return (request) => {
    const key = `${request.method} ${request.url.slice(apiUrl('').length)}`;
    const query = request.params.toString();
    const given = answers[`${key}?${query}`] ?? answers[key];
    const answer: unknown = typeof given === 'function' ? given() : given;
    if (answer === PENDING) return NEVER;
    if (answer === undefined || answer instanceof ApiError) {
      const { status, message } = answer ?? new ApiError(404, `No story answer for ${key}.`);
      const error = new HttpErrorResponse({ status, error: { message }, url: request.url });
      return throwError(() => error);
    }
    const answers$ = answer instanceof Promise ? from(answer) : of(answer);
    return answers$.pipe(map((body) => new HttpResponse({ status: 200, body, url: request.url })));
  };
}

function fakeSocket(acks: FakeSocket, events: FakeEvents): SocketService {
  const pushed = new Map<string, unknown>(Object.entries(events));
  listening = new Map();
  const emitWithAck = (event: ClientEvent): Promise<unknown> => {
    const given = event in acks ? acks[event] : PENDING;
    const answer: unknown = typeof given === 'function' ? given() : given;
    if (answer === PENDING) return new Promise<never>(() => undefined);
    return answer instanceof ApiError ? Promise.reject(answer) : Promise.resolve(answer);
  };
  const socket = {
    connected: true,
    on: (event: string, handler: Listener): void => {
      listening.set(event, [...(listening.get(event) ?? []), handler]);
      if (pushed.has(event)) queueMicrotask(() => handler(pushed.get(event)));
    },
    off: (): void => undefined,
    emit: (): void => undefined,
    connect: (): void => undefined,
    disconnect: (): void => undefined,
    timeout: (): { emitWithAck: typeof emitWithAck } => ({ emitWithAck }),
  };
  return { socket, ask: emitWithAck } as unknown as SocketService;
}

export function storyApp({
  session = 'user',
  api = {},
  socket = {},
  events = {},
  init,
}: StoryApp = {}): ReturnType<typeof applicationConfig> {
  const answers: FakeApi = {
    'POST auth/login': typeof session === 'string' ? SESSIONS[session] : (session ?? undefined),
    'POST auth/logout': {},
    'GET users/me/settings': DEFAULT_SETTINGS,
    'PUT users/me/settings': DEFAULT_SETTINGS,
    'GET game-settings/sprint': SPRINT_MODE_SETTINGS,
    'GET game-settings/highscore': HIGHSCORE_MODE_SETTINGS,
    'GET solo/sprint/seasons': SPRINT_SEASONS,
    'GET friends': NO_FRIENDS,
    'GET notifications': NO_NOTICES,
    'POST notifications/read': {},
    ...api,
  };
  return applicationConfig({
    providers: [
      provideRouter(
        [{ path: '**', children: [] }],
        withComponentInputBinding(),
        withNavigationErrorHandler(recoverFromMissingPage),
      ),
      provideHttpClient(withInterceptors([fakeApi(answers)])),
      { provide: STORY_APPS, useValue: true, multi: true },
      { provide: SocketService, useFactory: () => fakeSocket(socket, events) },
      provideAppInitializer(async (): Promise<void> => {
        if (inject(STORY_APPS).length > 1) {
          throw new Error('Two storyApp() decorators: the one in meta wins. Keep one per story.');
        }
        const injector = inject(Injector);
        if (session !== null) await inject(AuthStore).login({ username: '', password: '' });
        if (init) await runInInjectionContext(injector, init);
      }),
    ],
  });
}
