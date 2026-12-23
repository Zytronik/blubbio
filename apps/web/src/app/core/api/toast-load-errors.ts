import { type Signal, effect, inject, untracked } from '@angular/core';
import { ToastStore } from '../toasts/toast.store';
import { errorMessage } from './error-message';

export function toastLoadErrors(source: { error: Signal<unknown> }, what: string): void {
  const toasts = inject(ToastStore);
  effect(() => {
    const error = source.error();
    if (error)
      untracked(() => toasts.error({ title: `${what} couldn't load`, text: errorMessage(error) }));
  });
}
