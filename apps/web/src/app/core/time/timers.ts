import { DestroyRef, inject, signal, type Signal } from '@angular/core';

// Timers for components and pages, which may not start their own (lint: blubbio/no-raw-timers):
// each one has a single owner and stops.

// `draw` every frame until the returned function stops it, also from within `draw`.
export function frameLoop(draw: (now: number) => void): () => void {
  let stopped = false;
  let frame = 0;
  const next = (now: number): void => {
    draw(now);
    if (!stopped) frame = requestAnimationFrame(next);
  };
  frame = requestAnimationFrame(next);
  return () => {
    stopped = true;
    cancelAnimationFrame(frame);
  };
}

// `tick` every `ms` until the returned function stops it
export function repeat(ms: number, tick: () => void): () => void {
  const id = setInterval(tick, ms);
  return () => clearInterval(id);
}

// performance.now(), every `ms` while its component lives
export function ticker(ms: number): Signal<number> {
  const now = signal(performance.now());
  const stop = repeat(ms, () => now.set(performance.now()));
  inject(DestroyRef).onDestroy(stop);
  return now.asReadonly();
}

// One call waiting at a time: `run` again replaces it. Cancelled with its component.
export class Delay {
  private id: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.cancel());
  }

  run(ms: number, call: () => void): void {
    this.cancel();
    this.id = setTimeout(() => {
      this.id = undefined;
      call();
    }, ms);
  }

  cancel(): void {
    clearTimeout(this.id);
    this.id = undefined;
  }
}

// After every other listener of the event being handled, so one that takes it first can
// `preventDefault()`
export function afterOtherListeners(run: () => void): void {
  setTimeout(run);
}
import { Screen as _S } from '../../components/screen/screen';
