import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  model,
  output,
  signal,
} from '@angular/core';
import { rateAt, rateGraph } from '@blubbio/game';
import { css } from 'styled-system/css';
import { formatGameTime } from '../../../core/game/format-time';

const WIDTH = 1000;
const HEIGHT = 100;
const SAMPLES = 200;
export const DEFAULT_WINDOW_MS = 1500;
const WINDOW_STEP_MS = 500;
const WINDOW_STEPS = 10;

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

// Cubic curves through evenly spaced values, with the slopes of a monotone cubic (PCHIP): smooth,
// but never above a peak or below zero between two samples.
function smoothCurve(ys: number[], step: number): string {
  const slopes = ys.slice(1).map((y, i) => (y - (ys[i] ?? y)) / step);
  const tangents = ys.map((_, i) => {
    const before = slopes[i - 1];
    const after = slopes[i];
    if (before === undefined || after === undefined) return before ?? after ?? 0;
    return before * after <= 0 ? 0 : (2 * before * after) / (before + after);
  });
  const third = step / 3;
  return ys
    .slice(1)
    .map((y, i) => {
      const x = (i + 1) * step;
      const from = ys[i] ?? y;
      const c1 = `${x - step + third},${from + (tangents[i] ?? 0) * third}`;
      const c2 = `${x - third},${y - (tangents[i + 1] ?? 0) * third}`;
      return `C${c1} ${c2} ${x},${y}`;
    })
    .join(' ');
}

export type GraphReading = 'cleared' | 'shots';

const READINGS: Readonly<Record<GraphReading, { label: string; unit: string }>> = {
  cleared: { label: 'Bubbles cleared per second', unit: 'bubbles/s' },
  shots: { label: 'Shots per second', unit: 'shots/s' },
};

// The last reading the player picked, for every replay after
const READING_KEY = 'blubbio.replayGraph';

function readReading(): GraphReading {
  try {
    return localStorage.getItem(READING_KEY) === 'shots' ? 'shots' : 'cleared';
  } catch {
    return 'cleared';
  }
}

function writeReading(reading: GraphReading): void {
  try {
    localStorage.setItem(READING_KEY, reading);
  } catch {
    // Storage off: the next replay starts with bubbles cleared again.
  }
}

// The seek bar: bubbles cleared or shots per second over the game, averaged over ±window, with
// the garbage landings and the knockout marked. Click or drag to seek; hovering reads the rate at
// that moment.
@Component({
  selector: 'app-rate-graph',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': 'styles.root' },
  template: `
    <div [class]="styles.track">
      <svg
        [class]="styles.graph"
        [attr.viewBox]="viewBox"
        preserveAspectRatio="none"
        role="slider"
        tabindex="0"
        aria-label="Seek"
        [attr.aria-valuemin]="0"
        [attr.aria-valuemax]="duration()"
        [attr.aria-valuenow]="t()"
        [attr.aria-valuetext]="timeText()"
        (pointerdown)="press($event)"
        (pointermove)="drag($event)"
        (pointerleave)="hoverShare.set(null)"
      >
        <path [class]="areas[reading()]" [attr.d]="area()" />
        <line
          [class]="styles.average"
          x1="0"
          [attr.x2]="width"
          [attr.y1]="averageY()"
          [attr.y2]="averageY()"
          vector-effect="non-scaling-stroke"
        />
        @if (marks()) {
          @for (x of markXs; track x) {
            <line
              [class]="styles.mark"
              [attr.x1]="x"
              [attr.x2]="x"
              y1="0"
              [attr.y2]="height"
              vector-effect="non-scaling-stroke"
            />
          }
        }
        @for (x of landingXs(); track $index) {
          <line
            [class]="styles.landing"
            [attr.x1]="x"
            [attr.x2]="x"
            [attr.y1]="height - 12"
            [attr.y2]="height"
            vector-effect="non-scaling-stroke"
          />
        }
        @if (koX(); as x) {
          <line
            [class]="styles.ko"
            [attr.x1]="x"
            [attr.x2]="x"
            y1="0"
            [attr.y2]="height"
            vector-effect="non-scaling-stroke"
          />
        }
        @if (hover(); as at) {
          <line
            [class]="styles.hoverLine"
            [attr.x1]="at.x"
            [attr.x2]="at.x"
            y1="0"
            [attr.y2]="height"
            vector-effect="non-scaling-stroke"
          />
        }
        <line
          [class]="styles.playhead"
          [attr.x1]="playheadX()"
          [attr.x2]="playheadX()"
          y1="0"
          [attr.y2]="height"
          vector-effect="non-scaling-stroke"
        />
      </svg>
      @if (marks()) {
        <ol aria-label="Number keys jump here">
          @for (digit of digits; track digit) {
            <li [class]="styles.markLabel" [style.left.%]="digit * 10">{{ digit }}</li>
          }
        </ol>
      }
      @if (hover(); as at) {
        <p
          [class]="styles.tip"
          [style.left.%]="at.share * 100"
          [style.translate]="-at.share * 100 + '% 0'"
          aria-hidden="true"
        >
          {{ at.time }} · {{ at.rate }} {{ readings[reading()].unit }}
        </p>
      }
    </div>
    <div [class]="styles.legend">
      <button
        type="button"
        [class]="styles.toggle"
        [title]="'Switch to ' + readings[other()].label.toLowerCase()"
        (click)="flip()"
      >
        <span [class]="styles.squares" aria-hidden="true">
          <span [class]="behind[other()]"></span>
          <span [class]="front[reading()]"></span>
        </span>
        {{ readings[reading()].label }}
      </button>
      <span [class]="styles.item">
        <svg viewBox="0 0 16 16" aria-hidden="true" [class]="styles.swatch">
          <line [class]="styles.average" x1="0" x2="16" y1="8" y2="8" />
        </svg>
        Average {{ average().toFixed(2) }}
      </span>
      @if (landings().length > 0) {
        <span [class]="styles.item">
          <svg viewBox="0 0 16 16" aria-hidden="true" [class]="styles.swatch">
            <line [class]="styles.landing" x1="8" x2="8" y1="6" y2="16" />
          </svg>
          Garbage landed
        </span>
      }
      @if (koAt() !== null) {
        <span [class]="styles.item">
          <svg viewBox="0 0 16 16" aria-hidden="true" [class]="styles.swatch">
            <line [class]="styles.ko" x1="8" x2="8" y1="0" y2="16" />
          </svg>
          Knocked out
        </span>
      }
      <label
        [class]="styles.window"
        title="Each point counts what happened this far before and after it. Wider is smoother."
      >
        Smoothing ±{{ (window() / 1000).toFixed(1) }} s
        <input
          type="range"
          [class]="styles.slider"
          min="1"
          [max]="windowSteps"
          [value]="window() / windowStep"
          (input)="setWindow($event)"
        />
      </label>
    </div>
  `,
})
export class RateGraph {
  readonly shots = input.required<number[]>();
  // Bubbles each shot cleared, dropped ones included
  readonly cleared = input<number[]>([]);
  readonly reading = model<GraphReading>(readReading());
  readonly landings = input<number[]>([]);
  readonly koAt = input<number | null>(null);
  readonly duration = input.required<number>();
  readonly t = input.required<number>();
  // Where the number keys jump, shown for a moment after one is pressed
  readonly marks = input(false);
  readonly window = model(DEFAULT_WINDOW_MS);
  readonly seek = output<number>();

  protected readonly width = WIDTH;
  protected readonly height = HEIGHT;
  protected readonly viewBox = `0 0 ${WIDTH} ${HEIGHT}`;
  protected readonly windowStep = WINDOW_STEP_MS;
  protected readonly windowSteps = WINDOW_STEPS;
  protected readonly digits = DIGITS;
  protected readonly readings = READINGS;
  protected readonly markXs = DIGITS.map((digit) => (digit * WIDTH) / 10);
  // Under the pointer, from 0 to 1
  protected readonly hoverShare = signal<number | null>(null);

  protected readonly other = computed(() => (this.reading() === 'cleared' ? 'shots' : 'cleared'));
  // What each shot counts for: undefined counts each as one
  private readonly amounts = computed(() =>
    this.reading() === 'cleared' ? this.cleared() : undefined,
  );
  private readonly samples = computed(() =>
    rateGraph(this.shots(), this.duration(), {
      window: this.window(),
      sampleMs: Math.max(1, this.duration() / SAMPLES),
      amounts: this.amounts(),
    }),
  );
  protected readonly average = computed(() => {
    const duration = this.duration();
    const amounts = this.amounts();
    const total = amounts ? amounts.reduce((sum, n) => sum + n, 0) : this.shots().length;
    return duration > 0 ? (total * 1000) / duration : 0;
  });
  // The top of the graph: the fastest moment, with room above the average
  private readonly top = computed(() => Math.max(1, ...this.samples(), this.average() * 1.5));

  protected readonly area = computed(() => {
    const samples = this.samples();
    const top = this.top();
    const step = WIDTH / Math.max(1, samples.length - 1);
    const ys = samples.map((rate) => HEIGHT - (rate / top) * HEIGHT);
    return `M0,${HEIGHT} L0,${ys[0] ?? HEIGHT} ${smoothCurve(ys, step)} L${WIDTH},${HEIGHT} Z`;
  });
  protected readonly averageY = computed(() => HEIGHT - (this.average() / this.top()) * HEIGHT);
  protected readonly landingXs = computed(() => this.landings().map((at) => this.xOf(at)));
  protected readonly koX = computed(() => {
    const at = this.koAt();
    return at === null ? null : this.xOf(at);
  });
  protected readonly playheadX = computed(() => this.xOf(this.t()));
  protected readonly hover = computed(() => {
    const share = this.hoverShare();
    if (share === null) return null;
    const duration = this.duration();
    const at = Math.round(share * duration);
    return {
      share,
      x: share * WIDTH,
      time: formatGameTime(at),
      rate: rateAt(this.shots(), duration, at, this.window(), this.amounts()).toFixed(2),
    };
  });
  protected readonly timeText = computed(
    () => `${formatGameTime(this.t())} of ${formatGameTime(this.duration())}`,
  );

  protected readonly areas = {
    cleared: css({ fill: 'graph.cleared', opacity: 'muted' }),
    shots: css({ fill: 'graph.shots', opacity: 'muted' }),
  };
  // The reading shown in front; the other peeks out behind it, to say the label flips.
  protected readonly front = {
    cleared: css({
      pos: 'absolute',
      insetBlockEnd: '0',
      start: '0',
      w: 'spinner',
      h: 'spinner',
      rounded: 'sm',
      bg: 'graph.cleared',
    }),
    shots: css({
      pos: 'absolute',
      insetBlockEnd: '0',
      start: '0',
      w: 'spinner',
      h: 'spinner',
      rounded: 'sm',
      bg: 'graph.shots',
    }),
  };
  protected readonly behind = {
    cleared: css({
      pos: 'absolute',
      insetBlockStart: '0',
      end: '0',
      w: 'spinner',
      h: 'spinner',
      rounded: 'sm',
      bg: 'graph.cleared',
    }),
    shots: css({
      pos: 'absolute',
      insetBlockStart: '0',
      end: '0',
      w: 'spinner',
      h: 'spinner',
      rounded: 'sm',
      bg: 'graph.shots',
    }),
  };

  protected readonly styles = {
    root: css({ display: 'flex', flexDir: 'column', gap: 'field' }),
    track: css({ pos: 'relative' }),
    graph: css({
      display: 'block',
      w: 'full',
      h: 'seekBar',
      bg: 'bg.surface',
      rounded: 'sm',
      cursor: 'pointer',
      touchAction: 'none',
      _focusVisible: { layerStyle: 'focusRing' },
    }),
    average: css({ stroke: 'fg.muted', strokeWidth: 'thin', strokeDasharray: '4 4' }),
    landing: css({ stroke: 'status.error', strokeWidth: 'thick' }),
    ko: css({ stroke: 'status.error', strokeWidth: 'thick', strokeDasharray: '2 2' }),
    playhead: css({ stroke: 'fg.default', strokeWidth: 'thick' }),
    hoverLine: css({ stroke: 'fg.muted', strokeWidth: 'thin' }),
    mark: css({ stroke: 'fg.muted', strokeWidth: 'thin', strokeDasharray: '2 4' }),
    tip: css({
      pos: 'absolute',
      insetBlockStart: '4',
      py: '2',
      px: '8',
      bg: 'bg.raised',
      rounded: 'sm',
      textStyle: 'body.small',
      fontVariantNumeric: 'tabular-nums',
      whiteSpace: 'nowrap',
      pointerEvents: 'none',
    }),
    // Centred on its dashed line, at the top of the graph
    markLabel: css({
      pos: 'absolute',
      insetBlockStart: '4',
      translate: '-50% 0',
      minW: 'spinner',
      py: '2',
      px: '4',
      bg: 'bg.raised',
      rounded: 'sm',
      textStyle: 'body.small',
      fontWeight: 'bold',
      textAlign: 'center',
      pointerEvents: 'none',
      animation: 'fadeIn',
    }),
    legend: css({
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'center',
      columnGap: 'section',
      rowGap: 'field',
      textStyle: 'body.small',
      layerStyle: 'muted',
    }),
    item: css({ display: 'flex', alignItems: 'center', gap: 'field' }),
    toggle: css({
      display: 'flex',
      alignItems: 'center',
      gap: 'field',
      p: '0',
      bg: 'bg.clear',
      border: 'none',
      color: 'fg.default',
      textStyle: 'body.small',
      cursor: 'pointer',
      _hover: { opacity: 'muted' },
      _focusVisible: { layerStyle: 'focusRing' },
    }),
    squares: css({ pos: 'relative', w: 'icon', h: 'icon', flexShrink: '0' }),
    swatch: css({ w: 'spinner', h: 'spinner', flexShrink: '0' }),
    window: css({
      flex: '1',
      display: 'flex',
      justifyContent: 'flex-end',
      alignItems: 'center',
      gap: 'field',
      whiteSpace: 'nowrap',
    }),
    slider: css({ w: 'slider', accentColor: 'accent.default', cursor: 'pointer' }),
  };

  protected press(event: PointerEvent): void {
    if (event.currentTarget instanceof Element) {
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    this.seekTo(event);
  }

  protected drag(event: PointerEvent): void {
    this.hoverShare.set(this.shareOf(event));
    if (event.buttons === 1) this.seekTo(event);
  }

  protected flip(): void {
    this.reading.set(this.other());
    writeReading(this.reading());
  }

  protected setWindow(event: Event): void {
    if (event.target instanceof HTMLInputElement) {
      this.window.set(Number(event.target.value) * WINDOW_STEP_MS);
    }
  }

  private seekTo(event: PointerEvent): void {
    const share = this.shareOf(event);
    if (share !== null) this.seek.emit(Math.round(share * this.duration()));
  }

  private shareOf(event: PointerEvent): number | null {
    if (!(event.currentTarget instanceof Element)) return null;
    const box = event.currentTarget.getBoundingClientRect();
    return Math.min(1, Math.max(0, (event.clientX - box.left) / box.width));
  }

  private xOf(t: number): number {
    const duration = this.duration();
    return duration > 0 ? (t / duration) * WIDTH : 0;
  }
}
