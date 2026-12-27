import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import type { SoloMode } from '@blubbio/shared';

export type GalaxyView =
  'welcome' | 'start' | 'solo' | 'multi' | 'rooms' | 'room' | 'ranked' | SoloMode;
export const PLANET_NAMES = ['multiplayer', 'singleplayer', 'config'] as const;
export type PlanetName = (typeof PLANET_NAMES)[number];
export const MULTI_PLACES = ['ranked', 'rooms'] as const;
export type MultiPlace = (typeof MULTI_PLACES)[number];
export type SkyBody = 'config' | SoloMode | MultiPlace;
export type PickablePlanet = PlanetName | SkyBody;

export interface Spot {
  x: number;
  y: number;
  size: number;
}

export function onScreen(element: Element): Spot {
  const { left, top, width, height } = element.getBoundingClientRect();
  return { x: left + width / 2, y: top + height / 2, size: width };
}

@Injectable({ providedIn: 'root' })
export class Galaxy {
  private readonly shown = signal<GalaxyView | null>(null);
  readonly view = this.shown.asReadonly();
  readonly picked = signal<PlanetName>('multiplayer');
  readonly pickedMode = signal<SoloMode>('sprint');
  readonly pickedPlace = signal<MultiPlace>('ranked');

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

  showModeWhileOpen(mode: SoloMode): void {
    this.showWhileOpen(mode);
    this.pickedMode.set(mode);
  }
}
