import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import type { RoomPlayer } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { type Spot, onScreen } from '../../../../core/galaxy/galaxy';
import { RoomFlight, type RoomPlaces, offStage } from '../../../../core/galaxy/room-flight';
import { glide } from '../../../../core/motion/glide';
import { holdMidway } from '../../../../core/motion/hold-midway';
import { PlayerMoon } from '../../../../features/player-moon/player-moon';

export type Entrance = 'popping' | 'flying' | 'late' | 'changing';

const leavingMoon = css.raw({
  w: 'full',
  h: 'full',
  _flyingBack: { animation: 'var(--way-back, fadeOut) {durations.pick} {easings.flight} both' },
});
const popping = css.raw(leavingMoon, { animationStyle: 'pop' });

function flightFrom({ x, y, size }: Spot, element: Element): { translate: string; scale: string } {
  const here = onScreen(element);
  return { translate: `${x - here.x}px ${y - here.y}px`, scale: `${size / here.size}` };
}

@Component({
  selector: 'app-seat-moon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PlayerMoon],
  host: { '[class]': 'styles.root' },
  template: `
    <div [class]="styles[entrance()]">
      <app-player-moon
        [rank]="player().rank"
        [underText]="player().playing"
        [class]="player().connected ? '' : styles.away"
      />
    </div>
  `,
})
export class SeatMoon {
  readonly player = input.required<RoomPlayer>();
  readonly moonsBefore = input<ReadonlyMap<string, Spot> | null>(null);

  private readonly place = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly moon = viewChild.required(PlayerMoon);
  private readonly arriving = signal<Entrance>('popping');
  readonly entrance = this.arriving.asReadonly();

  protected readonly styles = {
    root: css({ display: 'block', w: 'full', h: 'full' }),
    flying: css(leavingMoon, { animationStyle: 'flyOut' }),
    changing: css(leavingMoon),
    popping: css(popping),
    late: css(popping),
    away: css({ opacity: 'inactive' }),
  };

  constructor() {
    const { arrival, home } = inject(RoomFlight);
    afterNextRender(() => {
      const before = this.moonsBefore();
      if (before) {
        this.changeSeat(before.get(this.player().id));
        return;
      }
      if (arrival && this.flyFrom(arrival)) {
        this.place.style.setProperty('--after', `${arrival.at - performance.now()}ms`);
        this.arriving.set('flying');
      }
    });
    inject(DestroyRef).onDestroy(() => {
      holdMidway(this.place);
      if (home && this.flyFrom(home)) {
        this.place.style.setProperty('--way-back', 'flyBack');
      }
    });
  }

  now(): [[string, Spot]] {
    return [[this.player().id, onScreen(this.place)]];
  }

  private changeSeat(before: Spot | undefined): void {
    this.arriving.set(before ? 'changing' : 'late');
    if (!before) return;
    const { translate, scale } = flightFrom(before, this.place);
    glide(this.place, { translate: [translate, '0 0'], scale: [scale, '1'] });
    this.moon().changeSize();
  }

  private flyFrom({ moons }: RoomPlaces): boolean {
    const spot = moons.get(this.player().username);
    if (!spot) return false;
    const { translate, scale } = flightFrom(offStage(spot, this.place), this.place);
    this.place.style.setProperty('--from', translate);
    this.place.style.setProperty('--from-scale', scale);
    return true;
  }
}
