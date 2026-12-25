import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import {
  type ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
  provideZonelessChangeDetection,
} from '@angular/core';
import {
  PreloadAllModules,
  TitleStrategy,
  provideRouter,
  withComponentInputBinding,
  withInMemoryScrolling,
  withNavigationErrorHandler,
  withPreloading,
  withRouterConfig,
} from '@angular/router';
import { routes } from './app.routes';
import { authInterceptor } from './core/auth/auth.interceptor';
import { RankedStore } from './core/ranked/ranked.store';
import { NoticeAlerts } from './core/channel/notice-alerts';
import { recoverFromMissingPage } from './core/navigation/page-not-loaded';
import { PageTitle } from './core/navigation/page-title';
import { showFirstPageOnceLoaded } from './core/loading/loading-screen';
import { SocketService } from './core/rooms/socket.service';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZonelessChangeDetection(),
    provideHttpClient(withFetch(), withInterceptors([authInterceptor])),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withInMemoryScrolling({ scrollPositionRestoration: 'enabled', anchorScrolling: 'enabled' }),
      withPreloading(PreloadAllModules),
      withNavigationErrorHandler(recoverFromMissingPage),
      withRouterConfig({ canceledNavigationResolution: 'computed' }),
    ),
    { provide: TitleStrategy, useExisting: PageTitle },
    provideAppInitializer(() => {
      inject(SocketService);
      inject(NoticeAlerts);
      inject(RankedStore);
      void showFirstPageOnceLoaded();
    }),
  ],
};
