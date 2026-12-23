import { inject } from '@angular/core';
import { Router } from '@angular/router';
import type { ReplayFile } from '@blubbio/shared';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { errorMessage } from '../api/error-message';
import { ToastStore } from '../toasts/toast.store';
import { readReplayFile } from './replay-bytes';

const REPLAY_FILE_URL = '/replays/file';
const REPLAY_OPEN_FAILED = "This replay couldn't be opened";

export const ReplayFileStore = signalStore(
  { providedIn: 'root' },
  withState<{ opened: ReplayFile | null }>({ opened: null }),
  withMethods((store) => {
    const router = inject(Router);
    const toasts = inject(ToastStore);
    return {
      async open(file: Blob): Promise<void> {
        try {
          const result = await readReplayFile(file);
          if ('error' in result) {
            toasts.error({ title: REPLAY_OPEN_FAILED, text: result.error });
            return;
          }
          const previous = store.opened();
          patchState(store, { opened: result.file });
          if (router.url === REPLAY_FILE_URL) return;
          if (!(await router.navigateByUrl(REPLAY_FILE_URL))) {
            patchState(store, { opened: previous });
          }
        } catch (error: unknown) {
          toasts.error({ title: REPLAY_OPEN_FAILED, text: errorMessage(error) });
        }
      },
    };
  }),
);
