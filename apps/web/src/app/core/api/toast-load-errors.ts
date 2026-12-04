import { type Signal, effect, inject, untracked } from '@angular/core';
import { ToastStore } from '../toasts/toast.store';
import { errorMessage } from './error-message';

// Says in a toast why a resource failed to load, once per failure; the page keeps a short note
// where the content would be. In an injection context.
export function toastLoadErrors(source: { error: Signal<unknown> }, what: string): void {
  const toasts = inject(ToastStore);
  effect(() => {
    const error = source.error();
    if (error) untracked(() => toasts.error(`${what} couldn't load. ${errorMessage(error)}`));
  });
}
