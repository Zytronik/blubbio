import { inject } from '@angular/core';
import type { ReplayFile } from '@blubbio/shared';
import { errorMessage } from '../api/error-message';
import { ToastStore } from '../toasts/toast.store';
import { downloadReplay } from './replay-bytes';

export const REPLAY_DOWNLOAD_FAILED = "The replay couldn't be downloaded";

export function replayDownload(): (file: ReplayFile) => void {
  const toasts = inject(ToastStore);
  return (file) => {
    downloadReplay(file).catch((error: unknown) =>
      toasts.error({ title: REPLAY_DOWNLOAD_FAILED, text: errorMessage(error) }),
    );
  };
}
