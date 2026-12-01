import { inject } from '@angular/core';
import { type CanActivateFn, Router } from '@angular/router';
import { AuthStore } from './auth.store';

// Both inject before awaiting: after an `await` there's no injection context anymore.

/** The game: a user or a guest. Without a session, the welcome screen first. */
export const sessionGuard: CanActivateFn = async (_route, state) => {
  const auth = inject(AuthStore);
  const router = inject(Router);
  return (
    (await auth.ensureSession()) ||
    router.createUrlTree(['/welcome'], {
      queryParams: state.url === '/' ? {} : { returnUrl: state.url },
    })
  );
};

/** The welcome screen: only without a session. */
export const welcomeGuard: CanActivateFn = async () => {
  const auth = inject(AuthStore);
  const router = inject(Router);
  return !(await auth.ensureSession()) || router.createUrlTree(['/']);
};
