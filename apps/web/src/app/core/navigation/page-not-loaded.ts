import { inject } from '@angular/core';
import { type NavigationError, RedirectCommand, Router } from '@angular/router';
import { ToastStore } from '../toasts/toast.store';

const BUNDLED_PAGE = /^\/(welcome\b.*|(solo|multi)\/?)?$/;
const LONGEST_WAIT_MS = 5000;

async function siteAnswers(): Promise<boolean> {
  try {
    const signal = AbortSignal.timeout(LONGEST_WAIT_MS);
    return (await fetch('/', { method: 'HEAD', cache: 'no-store', signal })).ok;
  } catch {
    return false;
  }
}

export function recoverFromMissingPage({ url }: NavigationError): RedirectCommand | null {
  const router = inject(Router);
  const toasts = inject(ToastStore);
  const tellPlayer = (): void =>
    toasts.error({
      title: "The page couldn't load",
      text: 'Check your connection and try again.',
    });

  if (router.navigated) {
    const page = router.url;
    void siteAnswers().then((answers) => {
      if (router.url !== page || router.currentNavigation()) return;
      if (answers) location.assign(url);
      else tellPlayer();
    });
    return null;
  }
  tellPlayer();
  return BUNDLED_PAGE.test(url) ? null : new RedirectCommand(router.parseUrl('/'));
}
