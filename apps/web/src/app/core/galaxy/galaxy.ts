import { DestroyRef, Injectable, inject, signal } from '@angular/core';

export type GalaxyView = 'welcome' | 'start';
export const PLANET_NAMES = ['multiplayer', 'singleplayer', 'config'] as const;
export type PlanetName = (typeof PLANET_NAMES)[number];

@Injectable({ providedIn: 'root' })
export class Galaxy {
  private readonly shown = signal<GalaxyView | null>(null);
  readonly view = this.shown.asReadonly();
  readonly picked = signal<PlanetName>('multiplayer');

  show(view: GalaxyView): void {
    this.shown.set(view);
  }

  showWhileOpen(view: GalaxyView): void {
    this.show(view);
    inject(DestroyRef).onDestroy(() => this.shown.set(null));
  }
}
