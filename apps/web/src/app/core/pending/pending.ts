import type { WritableSignal } from '@angular/core';

export type Mark = (on: boolean) => void;

export const flag =
  (pending: WritableSignal<boolean>): Mark =>
  (on) =>
    pending.set(on);

export const keyed =
  <K>(pending: WritableSignal<K | null>, key: K): Mark =>
  (on) =>
    pending.set(on ? key : null);

export async function whilePending<T>(mark: Mark, work: () => Promise<T>): Promise<T> {
  mark(true);
  try {
    return await work();
  } finally {
    mark(false);
  }
}
