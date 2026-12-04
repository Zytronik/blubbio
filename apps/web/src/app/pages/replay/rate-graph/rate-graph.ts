import { ChangeDetectionStrategy, Component, computed, input, model, output } from '@angular/core';
import { rateGraph } from '@blubbio/game';
import { css } from 'styled-system/css';
import { formatGameTime } from '../../../core/game/format-time';

const WIDTH = 1000;
const HEIGHT = 100;
const SAMPLES = 400;
export const DEFAULT_WINDOW_MS = 1500;
const WINDOW_STEP_MS = 500;
const WINDOW_STEPS = 10;

// The seek bar: shots per second over the game, averaged over ±window, with the garbage landings
// and the knockout marked. Click or drag to seek.
@Component({
  selector: 'app-rate-graph',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': 'styles.root' },
  template: `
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
    >
      <path [class]="styles.area" [attr.d]="area()" />
      <line
        [class]="styles.average"
        x1="0"
        [attr.x2]="width"
        [attr.y1]="averageY()"
        [attr.y2]="averageY()"
        vector-effect="non-scaling-stroke"
      />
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
      <line
        [class]="styles.playhead"
        [attr.x1]="playheadX()"
        [attr.x2]="playheadX()"
        y1="0"
        [attr.y2]="height"
        vector-effect="non-scaling-stroke"
      />
    </svg>
    <div [class]="styles.legend">
      <span>{{ average().toFixed(2) }} shots per second on average</span>
      <label [class]="styles.window">
        Averaged over ±{{ (window() / 1000).toFixed(1) }} s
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
  readonly landings = input<number[]>([]);
  readonly koAt = input<number | null>(null);
  readonly duration = input.required<number>();
  readonly t = input.required<number>();
  readonly window = model(DEFAULT_WINDOW_MS);
  readonly seek = output<number>();

  protected readonly width = WIDTH;
  protected readonly height = HEIGHT;
  protected readonly viewBox = `0 0 ${WIDTH} ${HEIGHT}`;
  protected readonly windowStep = WINDOW_STEP_MS;
  protected readonly windowSteps = WINDOW_STEPS;

  private readonly samples = computed(() =>
    rateGraph(this.shots(), this.duration(), {
      window: this.window(),
      sampleMs: Math.max(1, this.duration() / SAMPLES),
    }),
  );
  protected readonly average = computed(() => {
    const duration = this.duration();
    return duration > 0 ? (this.shots().length * 1000) / duration : 0;
  });
  // The top of the graph: the fastest moment, with room above the average
  private readonly top = computed(() => Math.max(1, ...this.samples(), this.average() * 1.5));

  protected readonly area = computed(() => {
    const samples = this.samples();
    const top = this.top();
    const step = WIDTH / Math.max(1, samples.length - 1);
    const points = samples.map((rate, i) => `L${i * step},${HEIGHT - (rate / top) * HEIGHT}`);
    return `M0,${HEIGHT} ${points.join(' ')} L${WIDTH},${HEIGHT} Z`;
  });
  protected readonly averageY = computed(() => HEIGHT - (this.average() / this.top()) * HEIGHT);
  protected readonly landingXs = computed(() => this.landings().map((at) => this.xOf(at)));
  protected readonly koX = computed(() => {
    const at = this.koAt();
    return at === null ? null : this.xOf(at);
  });
  protected readonly playheadX = computed(() => this.xOf(this.t()));
  protected readonly timeText = computed(
    () => `${formatGameTime(this.t())} of ${formatGameTime(this.duration())}`,
  );

  protected readonly styles = {
    root: css({ display: 'flex', flexDir: 'column', gap: 'field' }),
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
    area: css({ fill: 'accent.default', opacity: 'muted' }),
    average: css({ stroke: 'fg.muted', strokeWidth: 'thin', strokeDasharray: '4 4' }),
    landing: css({ stroke: 'status.error', strokeWidth: 'thick' }),
    ko: css({ stroke: 'status.error', strokeWidth: 'thick', strokeDasharray: '2 2' }),
    playhead: css({ stroke: 'fg.default', strokeWidth: 'thick' }),
    legend: css({
      display: 'flex',
      flexWrap: 'wrap',
      justifyContent: 'space-between',
      gap: 'stack',
      textStyle: 'body.small',
      layerStyle: 'muted',
    }),
    window: css({ display: 'flex', alignItems: 'center', gap: 'field' }),
    slider: css({ w: 'slider', accentColor: 'accent.default', cursor: 'pointer' }),
  };

  protected press(event: PointerEvent): void {
    if (event.currentTarget instanceof Element) {
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    this.seekTo(event);
  }

  protected drag(event: PointerEvent): void {
    if (event.buttons === 1) this.seekTo(event);
  }

  protected setWindow(event: Event): void {
    if (event.target instanceof HTMLInputElement) {
      this.window.set(Number(event.target.value) * WINDOW_STEP_MS);
    }
  }

  private seekTo(event: PointerEvent): void {
    if (!(event.currentTarget instanceof Element)) return;
    const box = event.currentTarget.getBoundingClientRect();
    const share = Math.min(1, Math.max(0, (event.clientX - box.left) / box.width));
    this.seek.emit(Math.round(share * this.duration()));
  }

  private xOf(t: number): number {
    const duration = this.duration();
    return duration > 0 ? (t / duration) * WIDTH : 0;
  }
}
