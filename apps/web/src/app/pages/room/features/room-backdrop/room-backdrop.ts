import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  type ElementRef,
  inject,
  input,
  viewChild,
} from '@angular/core';
import { css } from 'styled-system/css';
import type { SkyBody, Spot } from '../../../../core/galaxy/galaxy';
import { GOES_FIRST } from '../../../../core/galaxy/galaxy-page';
import { RoomFlight } from '../../../../core/galaxy/room-flight';
import { units } from '../../../../core/galaxy/sky-map';
import { glide } from '../../../../core/motion/glide';
import { holdMidway } from '../../../../core/motion/hold-midway';
import { Planet } from '../../../../features/planet/planet';

const PLANET = { x: -45, y: 895, size: 150 };
const ORBITS = { left: 543, right: 875 };

const orbit = css.raw(GOES_FIRST, {
  display: { base: 'none', _wide: 'block' },
  pos: 'absolute',
  borderWidth: 'thick',
  borderStyle: 'dashed',
  borderColor: 'sky.line',
  rounded: 'full',
  pointerEvents: 'none',
  animationStyle: 'unfold',
});

@Component({
  selector: 'app-room-backdrop',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Planet],
  host: { '[class]': 'styles.root' },
  template: `
    <div [class]="styles.leftOrbit"></div>
    <div [class]="styles.rightOrbit"></div>
    <div #place [class]="styles.planet" [style]="landing">
      <div #swaying [class]="styles.swaying">
        <app-planet [name]="planet()" [closeUp]="true" [underText]="true" />
        <div [class]="styles.haze"></div>
      </div>
    </div>
  `,
})
export class RoomBackdrop {
  readonly planet = input.required<SkyBody>();

  private readonly place = viewChild.required<ElementRef<HTMLElement>>('place');
  private readonly swaying = viewChild.required<ElementRef<HTMLElement>>('swaying');
  protected readonly landing = flightFrom(inject(RoomFlight).arrival?.planet);

  protected readonly styles = {
    root: css({ display: 'contents' }),
    leftOrbit: css(orbit, {
      stageX: PLANET.x - ORBITS.left,
      stageY: PLANET.y - ORBITS.left,
      maskImage: 'linear-gradient(black 17%, transparent 22%)',
      stageW: 2 * ORBITS.left,
      stageH: 2 * ORBITS.left,
    }),
    rightOrbit: css(orbit, {
      stageX: PLANET.x - ORBITS.right,
      stageY: PLANET.y - ORBITS.right,
      maskImage: 'linear-gradient(black 28%, transparent 32%)',
      stageW: 2 * ORBITS.right,
      stageH: 2 * ORBITS.right,
    }),
    planet: css({
      display: { base: 'none', _wide: 'block' },
      pos: 'absolute',
      stageX: PLANET.x - PLANET.size / 2,
      stageY: PLANET.y - PLANET.size / 2,
      stageW: PLANET.size,
      stageH: PLANET.size,
      animationStyle: 'flyOut',
      _flyingBack: { animation: 'flyBack {durations.pick} {easings.flight} both' },
    }),
    swaying: css({
      w: 'full',
      h: 'full',
      animationStyle: 'sway',
      '--float-time': '11s',
      '--float-tilt': '10deg',
    }),
    haze: css(GOES_FIRST, {
      pos: 'absolute',
      inset: '0',
      rounded: 'full',
      bg: 'bg.canvas',
      opacity: 'haze',
      animationStyle: 'unfold',
    }),
  };

  constructor() {
    const { home } = inject(RoomFlight);
    inject(DestroyRef).onDestroy(() => {
      const place = this.place().nativeElement;
      holdMidway(place);
      for (const [name, value] of Object.entries(flightFrom(home?.planet))) {
        place.style.setProperty(name, value);
      }
      const swaying = this.swaying().nativeElement;
      const { rotate } = getComputedStyle(swaying);
      swaying.style.animation = 'none';
      glide(swaying, { rotate: [rotate, '0deg'] });
    });
  }
}

function flightFrom(from: Spot | undefined): Readonly<Record<'--from' | '--from-scale', string>> {
  return {
    '--from': from ? `${units(from.x - PLANET.x)} ${units(from.y - PLANET.y)}` : '0 0',
    '--from-scale': `${from ? from.size / PLANET.size : 0.4}`,
  };
}
