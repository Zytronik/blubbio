import { inject } from '@angular/core';
import { RankedStore } from '../app/core/ranked/ranked.store';

export const IN_THE_QUEUE = {
  socket: { 'ranked:watch': { queued: 3, playing: 2, waited: 42_000 } },
  init: async (): Promise<void> => {
    const ranked = inject(RankedStore);
    await ranked.watch();
    ranked.unwatch();
  },
};
