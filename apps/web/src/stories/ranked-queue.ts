import { inject } from '@angular/core';
import type { RankedJoinResult } from '@blubbio/shared';
import { RankedStore } from '../app/core/ranked/ranked.store';
import { serverSends } from './story-app';

export function joinsTheQueue(): RankedJoinResult {
  serverSends('ranked:queue', 0);
  return { ok: true };
}

export const NOT_QUEUED = { 'ranked:watch': { queued: 3, playing: 4, waited: null } };

export async function onTheRankedPage(): Promise<void> {
  const ranked = inject(RankedStore);
  ranked.shownOnPage.set(true);
  await ranked.watch();
}

export const IN_THE_QUEUE = {
  socket: { 'ranked:watch': { queued: 3, playing: 2, waited: 42_000 } },
  events: { 'ranked:queue': 42_000 },
};
