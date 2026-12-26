import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import type { SoloMode } from '@blubbio/shared';

export type GalaxyView = 'welcome' | 'start' | 'solo' | 'survival';
export const PLANET_NAMES = ['multiplayer', 'singleplayer', 'config'] as const;
export type PlanetName = (typeof PLANET_NAMES)[number];
export type LonePlanet = Exclude<PlanetName, 'singleplayer'>;
export type PickablePlanet = PlanetName | SoloMode;

@Injectable({ providedIn: 'root' })
export class Galaxy {
  private readonly shown = signal<GalaxyView | null>(null);
  readonly view = this.shown.asReadonly();
  readonly picked = signal<PlanetName>('multiplayer');
  readonly pickedMode = signal<SoloMode>('sprint');

  show(view: GalaxyView): void {
    this.shown.set(view);
  }

  showWhileOpen(view: GalaxyView): void {
    this.show(view);
    inject(DestroyRef).onDestroy(() => {
      this.shown.set(null);
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    });
  }
}
