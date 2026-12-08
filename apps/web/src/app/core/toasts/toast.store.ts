import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { errorMessage } from '../api/error-message';
import { type Mark, whilePending } from '../pending/pending';

export interface Toast {
  id: number;
  status: 'success' | 'error';
  text: string;
}

const DURATION_MS = { success: 4000, error: 7000 } as const;
const MAX_TOASTS = 3;

export const ToastStore = signalStore(
  { providedIn: 'root' },
  withState<{ toasts: Toast[] }>({ toasts: [] }),
  withMethods((store) => {
    let nextId = 0;

    const dismiss = (id: number): void => {
      patchState(store, { toasts: store.toasts().filter((toast) => toast.id !== id) });
    };

    const show = (status: Toast['status'], text: string): void => {
      const toast: Toast = { id: nextId++, status, text };
      patchState(store, { toasts: [...store.toasts(), toast].slice(-MAX_TOASTS) });
      setTimeout(() => dismiss(toast.id), DURATION_MS[status]);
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
      success: (text: string): void => show('success', text),
      error: (text: string): void => show('error', text),
      attempt,
      dismiss,
    };
  }),
);
