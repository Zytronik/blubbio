import { DestroyRef, inject, signal, type Signal } from '@angular/core';

export function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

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

export function repeat(ms: number, tick: () => void): () => void {
  const id = setInterval(tick, ms);
  return () => clearInterval(id);
}

export function ticker(ms: number, read: () => number = () => performance.now()): Signal<number> {
  const now = signal(read());
  every(ms, () => now.set(read()));
  return now.asReadonly();
}

export function every(ms: number, run: () => void): void {
  inject(DestroyRef).onDestroy(repeat(ms, run));
}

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

export function afterOtherListeners(run: () => void): void {
  setTimeout(run);
}
