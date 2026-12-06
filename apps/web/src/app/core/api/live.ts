import { resource, type ResourceRef } from '@angular/core';
import { every } from '../time/timers';

const RELOAD_MS = 3000;
// Runs now and again every few seconds while the page is open.
export function keepFresh(load: () => void): void {
  load();
  every(RELOAD_MS, load);
}

// Loads now and again every few seconds while the page is open.
export function liveResource<T>(loader: () => Promise<T>): ResourceRef<T | undefined> {
  const data = resource({ loader });
  every(RELOAD_MS, () => data.reload());
  return data;
}

// `0:42`, `12:05`, `1:02:05`
export function formatSince(iso: string, now: number): string {
  const total = Math.max(0, Math.floor((now - Date.parse(iso)) / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = String(total % 60).padStart(2, '0');
  return hours > 0
    ? `${hours}:${String(minutes).padStart(2, '0')}:${seconds}`
    : `${minutes}:${seconds}`;
}
