import { DOCUMENT, DestroyRef, afterNextRender, inject } from '@angular/core';

const MAY_TAKE_FOCUS = 'app-toaster, [aria-modal="true"]';

export function holdFocus(dialog: () => HTMLElement): void {
  const document = inject(DOCUMENT);
  const opener = document.activeElement;
  const focusDialog = (): void => dialog().focus({ preventScroll: true });
  const keepFocus = ({ target }: FocusEvent): void => {
    if (target instanceof Element && !target.closest(MAY_TAKE_FOCUS)) focusDialog();
  };

  afterNextRender(() => {
    focusDialog();
    document.addEventListener('focusin', keepFocus);
  });
  inject(DestroyRef).onDestroy(() => {
    document.removeEventListener('focusin', keepFocus);
    const element = dialog();
    element.removeAttribute('aria-modal');
    const focused = document.activeElement;
    const nobodyElse = focused === document.body || element.contains(focused);
    if (nobodyElse && opener instanceof HTMLElement) {
      opener.focus({ preventScroll: true });
    }
  });
}
