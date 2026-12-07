import { DestroyRef, inject } from '@angular/core';

interface Destroyable {
  destroy(): void;
}

export class MountedBoards<R extends Destroyable> {
  private gone = false;
  private renderers: readonly R[] = [];
  private stop: (() => void) | null = null;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.gone = true;
      this.stop?.();
      for (const renderer of this.renderers) renderer.destroy();
    });
  }

  get destroyed(): boolean {
    return this.gone;
  }

  async mount(
    create: () => Promise<readonly R[]>,
    start: (renderers: readonly R[]) => () => void,
  ): Promise<void> {
    let renderers: readonly R[];
    try {
      renderers = await create();
    } catch (error: unknown) {
      if (this.gone) return;
      throw error;
    }
    if (this.gone) {
      for (const renderer of renderers) renderer.destroy();
      return;
    }
    this.renderers = renderers;
    this.stop = start(renderers);
  }
}
