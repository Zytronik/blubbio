import { inject } from '@angular/core';
import { Router } from '@angular/router';
import type { ReplayFile } from '@blubbio/shared';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { ToastStore } from '../toasts/toast.store';
import { readReplayFile } from './replay-bytes';

const REPLAY_FILE_URL = '/replays/file';

// A replay opened from a file, held in memory while /replays/file shows it.
export const ReplayFileStore = signalStore(
  { providedIn: 'root' },
  withState<{ opened: ReplayFile | null }>({ opened: null }),
  withMethods((store) => {
    const router = inject(Router);
    const toasts = inject(ToastStore);
    return {
      async open(file: Blob): Promise<void> {
        const result = await readReplayFile(file);
        if ('error' in result) {
          toasts.error(result.error);
          return;
        }
        const previous = store.opened();
        patchState(store, { opened: result.file });
        if (router.url === REPLAY_FILE_URL) return;
        // Leaving a running game asks first: staying keeps what was open.
        if (!(await router.navigateByUrl(REPLAY_FILE_URL))) patchState(store, { opened: previous });
      },
    };
  }),
);
