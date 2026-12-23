import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import type { MessagePriority } from '@blubbio/shared';
import { errorMessage } from '../api/error-message';
import { type Mark, whilePending } from '../pending/pending';
import { AwayAlert } from './away-alert';

export interface Toast {
  id: number;
  status: 'success' | 'error';
  text: string;
}

const DURATION_MS = { success: 4000, error: 7000 } as const;
const READING_MS_PER_CHARACTER = 60;
const MAX_TOASTS = 3;

export const ToastStore = signalStore(
  { providedIn: 'root' },
  withState<{ toasts: Toast[] }>({ toasts: [] }),
  withMethods((store) => {
    const away = inject(AwayAlert);
    let nextId = 0;

    const dismiss = (id: number): void => {
      patchState(store, { toasts: store.toasts().filter((toast) => toast.id !== id) });
    };

    const show = (
      status: Toast['status'],
      text: string,
      priority: MessagePriority = 'normal',
      link: string | null = null,
    ): void => {
      const toast: Toast = { id: nextId++, status, text };
      patchState(store, { toasts: [...store.toasts(), toast].slice(-MAX_TOASTS) });
      const readingMs = text.length * READING_MS_PER_CHARACTER;
      const dismissOnceRead = (): void => {
        setTimeout(() => dismiss(toast.id), Math.max(DURATION_MS[status], readingMs));
      };
      if (priority === 'high') away.show(text, link, dismissOnceRead);
      else dismissOnceRead();
    };

    const attempt = async (
      mark: Mark,
      work: () => Promise<unknown>,
      failed?: string,
    ): Promise<boolean> => {
      try {
        await whilePending(mark, work);
        return true;
      } catch (error: unknown) {
        const message = errorMessage(error);
        show('error', failed === undefined ? message : `${failed} ${message}`);
        return false;
      }
    };

    return {
      success: (text: string, priority?: MessagePriority, link?: string): void =>
        show('success', text, priority, link),
      error: (text: string): void => show('error', text),
      attempt,
      dismiss,
    };
  }),
);
