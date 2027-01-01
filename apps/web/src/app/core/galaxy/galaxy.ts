import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { type SoloMode, isOneOf } from '@blubbio/shared';
import { FLIGHT_MS, PICK_MS } from '../../../../theme/durations';
import { reducedMotion } from '../motion/reduced-motion';
import { Delay } from '../time/timers';

export type SkyView =
  'welcome' | 'start' | 'solo' | 'multi' | 'rooms' | 'room' | 'ranked' | SoloMode;
const PASSING_VIEWS = ['profile', 'notifications', 'download'] as const;
export type PassingView = (typeof PASSING_VIEWS)[number];
export type GalaxyView = SkyView | PassingView;
export type SatellitePlace = 'home' | 'besideWindow' | 'pastTheWindow';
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

function passesTheSky(view: GalaxyView | null): view is PassingView {
  return isOneOf(PASSING_VIEWS, view);
}

function satelliteDuring(view: GalaxyView, before: SatellitePlace): SatellitePlace {
  if (view === 'download') return 'besideWindow';
  return passesTheSky(view) && before !== 'home' ? 'pastTheWindow' : 'home';
}

@Injectable({ providedIn: 'root' })
export class Galaxy {
  private readonly shown = signal<GalaxyView | null>(null);
  readonly view = this.shown.asReadonly();
  private readonly lastSky = signal<SkyView>('start');
  readonly sky = this.lastSky.asReadonly();
  readonly passing = computed((): PassingView | null => {
    const view = this.view();
    return passesTheSky(view) ? view : null;
  });
  private readonly flewBack = signal(false);
  readonly returned = this.flewBack.asReadonly();
  private readonly keptSatellite = signal<SatellitePlace>('home');
  readonly satellite = computed(() => (this.view() === null ? 'home' : this.keptSatellite()));
  private last: GalaxyView | null = null;
  readonly picked = signal<PlanetName>('multiplayer');
  readonly pickedMode = signal<SoloMode>('sprint');
  readonly pickedPlace = signal<MultiPlace>('ranked');
  private readonly phase = signal<'flying' | 'lighting up' | 'settled'>('settled');
  readonly arrived = computed(() => this.phase() !== 'flying');
  readonly settled = computed(() => this.phase() === 'settled');
  readonly showsBadge = computed(() => {
    const view = this.view();
    return view !== null && view !== 'welcome' && view !== 'profile';
  });
  private readonly landing = new Delay();

  show(view: GalaxyView): void {
    this.flewBack.set(passesTheSky(this.last) && view === this.sky());
    this.keptSatellite.update((before) => satelliteDuring(view, before));
    this.last = view;
    this.shown.set(view);
    if (!passesTheSky(view)) this.lastSky.set(view);
    this.phase.set('flying');
    this.landing.run(reducedMotion() ? 0 : FLIGHT_MS, () => {
      this.phase.set('lighting up');
      this.landing.run(PICK_MS, () => this.phase.set('settled'));
    });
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
