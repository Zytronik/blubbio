import { inject } from '@angular/core';
import { type CanActivateFn, Router } from '@angular/router';
import { returnPath } from '../navigation/return-url';
import { AuthStore } from './auth.store';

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

export const restoresSession: CanActivateFn = () => {
  void inject(AuthStore).ensureSession();
  return true;
};

export const adminGuard: CanActivateFn = async () => {
  const auth = inject(AuthStore);
  const router = inject(Router);
  return ((await auth.ensureSession()) && auth.isAdmin()) || router.createUrlTree(['/']);
};

export const welcomeGuard: CanActivateFn = async ({ queryParamMap }) => {
  const auth = inject(AuthStore);
  const router = inject(Router);
  return (
    !(await auth.ensureSession()) || router.parseUrl(returnPath(queryParamMap.get('returnUrl')))
  );
};
