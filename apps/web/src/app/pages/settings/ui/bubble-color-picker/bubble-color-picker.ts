import { ChangeDetectionStrategy, Component, computed, input, model } from '@angular/core';
import {
  SETTING_LIMITS,
  type BubbleColors,
  type Vision,
  closestPair,
  heptagonColors,
  heptagonHues,
  wheelColor,
} from '@blubbio/shared';
import { css } from 'styled-system/css';

const RADIUS = 90;
const WEDGE_DEGREES = 5;
const CORNER_RADIUS = 9;
const SWATCH_RADIUS = 8;
const CLEAR_DISTANCE = 0.1;
const APART_DISTANCE = 0.05;

const SEEN_BY: Readonly<Record<Vision, string>> = {
  normal: 'for everyone',
  deutan: 'for players with green-weak color blindness',
  protan: 'for players with red-weak color blindness',
};

function verdict(distance: number): string {
  if (distance >= CLEAR_DISTANCE) return 'Every pair stays clearly apart.';
  if (distance >= APART_DISTANCE) return 'Every pair stays apart.';
  return 'Two colors look alike: turn the wheel a little.';
}

interface Point {
  x: number;
  y: number;
}

function pointAt(hue: number, radius: number): Point {
  const angle = (hue * Math.PI) / 180;
  return { x: radius * Math.cos(angle), y: -radius * Math.sin(angle) };
}

function wedge(hue: number): string {
  const from = pointAt(hue, RADIUS);
  const to = pointAt(hue + WEDGE_DEGREES, RADIUS);
  return `M0,0 L${from.x},${from.y} A${RADIUS},${RADIUS} 0 0 0 ${to.x},${to.y} Z`;
}

const WHEEL = Array.from({ length: 360 / WEDGE_DEGREES }, (_, i) => {
  const hue = i * WEDGE_DEGREES;
  return { path: wedge(hue), color: wheelColor(hue + WEDGE_DEGREES / 2, 100) };
});
const CENTER = wheelColor(0, 0);

@Component({
  selector: 'app-bubble-color-picker',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': 'styles.root' },
  template: `
    <svg
      viewBox="-100 -100 200 200"
      [class]="disabled() ? styles.disabled : styles.wheel"
      role="img"
      [attr.aria-label]="label()"
      (pointerdown)="grab($event)"
      (pointermove)="drag($event)"
    >
      <defs>
        <radialGradient id="bubble-wheel-center">
          <stop offset="0" [attr.stop-color]="center" />
          <stop offset="1" [attr.stop-color]="center" stop-opacity="0" />
        </radialGradient>
      </defs>
      @for (slice of wheel; track $index) {
        <path [attr.d]="slice.path" [attr.fill]="slice.color" />
      }
      <circle r="90" fill="url(#bubble-wheel-center)" />
      <polygon [attr.points]="outline()" fill="none" stroke="white" stroke-width="2" />
      @for (corner of corners(); track $index) {
        <circle
          [attr.cx]="corner.x"
          [attr.cy]="corner.y"
          [attr.r]="cornerRadius"
          [attr.fill]="corner.color"
          stroke="white"
          stroke-width="2"
        />
      }
    </svg>
    @if (closest(); as pair) {
      <p [class]="styles.readout" role="status">
        <span [class]="styles.verdict">{{ pair.verdict }}</span>
        <span [class]="styles.pair">
          Most alike {{ pair.seenBy }}
          <svg viewBox="-20 -10 40 20" [class]="styles.swatches" aria-hidden="true">
            <circle cx="-9" [attr.r]="swatchRadius" [attr.fill]="pair.colors[0]" />
            <circle cx="9" [attr.r]="swatchRadius" [attr.fill]="pair.colors[1]" />
          </svg>
        </span>
      </p>
    }
  `,
})
export class BubbleColorPicker {
  readonly colors = model.required<BubbleColors>();
  readonly disabled = input(false);

  protected readonly wheel = WHEEL;
  protected readonly center = CENTER;
  protected readonly cornerRadius = CORNER_RADIUS;
  protected readonly swatchRadius = SWATCH_RADIUS;

  protected readonly corners = computed(() => {
    const { hue, colorfulness } = this.colors();
    const radius = (RADIUS * colorfulness) / 100;
    const colors = heptagonColors(this.colors());
    return heptagonHues(hue).map((corner, i) => ({
      ...pointAt(corner, radius),
      color: colors[i] ?? CENTER,
    }));
  });
  protected readonly closest = computed(() => {
    if (this.disabled()) return null;
    const pair = closestPair(heptagonColors(this.colors()));
    return pair && { ...pair, verdict: verdict(pair.distance), seenBy: SEEN_BY[pair.vision] };
  });
  protected readonly outline = computed(() =>
    this.corners()
      .map(({ x, y }) => `${x},${y}`)
      .join(' '),
  );
  protected readonly label = computed(
    () => `Bubble colors: hue ${this.colors().hue}°, colorfulness ${this.colors().colorfulness} %`,
  );

  protected readonly styles = {
    root: css({ display: 'flex', flexDir: 'column', gap: 'field' }),
    readout: css({ display: 'flex', flexDir: 'column', gap: '4', textStyle: 'body.small' }),
    verdict: css({ textStyle: 'body.label' }),
    pair: css({ display: 'flex', alignItems: 'center', gap: 'field', layerStyle: 'muted' }),
    swatches: css({ w: '48', h: '24' }),
    wheel: css({ w: 'colorWheel', h: 'colorWheel', cursor: 'grab', touchAction: 'none' }),
    disabled: css({ w: 'colorWheel', h: 'colorWheel', opacity: 'inactive' }),
  };

  protected grab(event: PointerEvent): void {
    if (this.disabled() || !(event.currentTarget instanceof SVGSVGElement)) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    this.pick(event, event.currentTarget);
  }

  protected drag(event: PointerEvent): void {
    const target = event.currentTarget;
    if (!(target instanceof SVGSVGElement) || !target.hasPointerCapture(event.pointerId)) return;
    this.pick(event, target);
  }

  private pick(event: PointerEvent, wheel: SVGSVGElement): void {
    const box = wheel.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) * 200 - 100;
    const y = ((event.clientY - box.top) / box.height) * 200 - 100;
    const degrees = Math.round((Math.atan2(-y, x) * 180) / Math.PI);
    const { max } = SETTING_LIMITS.colorfulness;
    this.colors.set({
      hue: (degrees + 360) % 360,
      colorfulness: Math.min(max, Math.round((Math.hypot(x, y) / RADIUS) * 100)),
    });
  }
}
