import { DestroyRef, inject, signal, type Signal } from '@angular/core';

// The app's timers: ui, features and pages may not start their own (lint: blubbio/no-raw-timers).
// Each one has a single owner and stops with it.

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

// `read()` (performance.now() unless given, Date.now for wall-clock times) every `ms` while
// its owner lives
export function ticker(ms: number, read: () => number = () => performance.now()): Signal<number> {
  const now = signal(read());
  every(ms, () => now.set(read()));
  return now.asReadonly();
}

// `run` every `ms` while its owner lives
export function every(ms: number, run: () => void): void {
  inject(DestroyRef).onDestroy(repeat(ms, run));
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
