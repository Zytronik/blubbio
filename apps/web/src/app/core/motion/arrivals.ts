import { computed } from '@angular/core';
import type { Ms } from '@blubbio/game';
import type { PerformanceTime } from '../time/performance-time';

export const LISTS_ARRIVE_MS = 580;
const BETWEEN_ROWS_MS = 45;

export function arrivals(rowsChanged: () => void): (place: number) => string {
  const openedAt: PerformanceTime = performance.now();
  const first = computed<Ms>(() => {
    rowsChanged();
    return Math.max(0, LISTS_ARRIVE_MS - (performance.now() - openedAt));
  });
  return (place) => `${first() + place * BETWEEN_ROWS_MS}ms`;
}
