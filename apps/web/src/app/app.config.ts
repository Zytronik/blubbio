import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import {
  type ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
  provideZonelessChangeDetection,
} from '@angular/core';
import { provideRouter, withComponentInputBinding, withRouterConfig } from '@angular/router';
import { routes } from './app.routes';
import { authInterceptor } from './core/auth/auth.interceptor';
import { RankedStore } from './core/ranked/ranked.store';
import { FriendAlerts } from './core/channel/friend-alerts';
import { SocketService } from './core/rooms/socket.service';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZonelessChangeDetection(),
    provideHttpClient(withFetch(), withInterceptors([authInterceptor])),
    provideRouter(
      routes,
      withComponentInputBinding(),
      // A guard that refuses the browser's back button leaves the address bar where it was.
      withRouterConfig({ canceledNavigationResolution: 'computed' }),
    ),
    // Connected from the start, not only once a page needs it: being connected is being online
    // for the channel and for friends.
    provideAppInitializer(() => {
      inject(SocketService);
      inject(FriendAlerts);
      inject(RankedStore);
    }),
  ],
};
