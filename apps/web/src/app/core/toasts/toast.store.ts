import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import type { MessagePriority } from '@blubbio/shared';
import { errorMessage } from '../api/error-message';
import { type Mark, whilePending } from '../pending/pending';
import { AwayAlert } from './away-alert';

type SuccessIcon = 'check' | 'game' | 'link' | 'message' | 'person';

export interface ToastText {
  title: string;
  text: string;
}

export interface ToastContent extends ToastText {
  icon: SuccessIcon;
}

type NewToast =
  (ToastContent & { status: 'success' }) | (ToastText & { status: 'error'; icon: 'alert' });

export type Toast = NewToast & { id: number };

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
      content: NewToast,
      priority: MessagePriority = 'normal',
      link: string | null = null,
    ): void => {
      const toast: Toast = { ...content, id: nextId++ };
      patchState(store, { toasts: [...store.toasts(), toast].slice(-MAX_TOASTS) });
      const readingMs = (content.title.length + content.text.length) * READING_MS_PER_CHARACTER;
      const dismissOnceRead = (): void => {
        setTimeout(() => dismiss(toast.id), Math.max(DURATION_MS[content.status], readingMs));
      };
      if (priority === 'high') away.show(content, link, dismissOnceRead);
      else dismissOnceRead();
    };

    const error = (content: ToastText): void =>
      show({ ...content, status: 'error', icon: 'alert' });

    const attempt = async (
      mark: Mark,
      work: () => Promise<unknown>,
      failed: string,
    ): Promise<boolean> => {
      try {
        await whilePending(mark, work);
        return true;
      } catch (problem: unknown) {
        error({ title: failed, text: errorMessage(problem) });
        return false;
      }
    };

    return {
      success: (content: ToastContent, priority?: MessagePriority, link?: string): void =>
        show({ ...content, status: 'success' }, priority, link),
      error,
      attempt,
      dismiss,
    };
  }),
);
