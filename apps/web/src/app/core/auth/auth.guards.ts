import { inject } from '@angular/core';
import { type CanActivateFn, Router } from '@angular/router';
import { canSpectate } from '@blubbio/shared';
import { AuthStore } from './auth.store';

// Both inject before awaiting: after an `await` there's no injection context anymore.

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

export const adminGuard: CanActivateFn = async () => {
  const auth = inject(AuthStore);
  const router = inject(Router);
  return ((await auth.ensureSession()) && auth.isAdmin()) || router.createUrlTree(['/']);
};

export const spectateGuard: CanActivateFn = async () => {
  const auth = inject(AuthStore);
  const router = inject(Router);
  const user = (await auth.ensureSession()) ? auth.user() : null;
  return (user !== null && canSpectate(user)) || router.createUrlTree(['/']);
};

export const welcomeGuard: CanActivateFn = async () => {
  const auth = inject(AuthStore);
  const router = inject(Router);
  return !(await auth.ensureSession()) || router.createUrlTree(['/']);
};
