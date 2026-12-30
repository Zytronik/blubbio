import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import type { DatedValue, IsoTime } from '@blubbio/shared';
import { css } from 'styled-system/css';

interface TrendPoint extends DatedValue {
  x: number;
  y: number;
}

const DAY_MS = 86_400_000;
const GRID = [0, 50, 100] as const;

const dot = css.raw({
  pos: 'absolute',
  w: '16',
  h: '16',
  translate: '-50% -50%',
  rounded: 'full',
  borderWidth: 'heavy',
  borderStyle: 'solid',
  borderColor: 'fg.default',
  bg: '[var(--planet)]',
});

@Component({
  selector: 'app-trend-graph',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { role: 'img', '[attr.aria-label]': 'summary()', '[class]': 'styles.root' },
  template: `
    <div [class]="styles.axis">
      @for (line of grid(); track line.y) {
        <span [class]="styles.label" [style.inset-block-start.%]="line.y">{{ line.label }}</span>
      }
    </div>
    <div
      [class]="styles.plot"
      (pointermove)="pointAt($event)"
      (pointerdown)="pointAt($event)"
      (pointerleave)="pointed.set(null)"
    >
      @for (line of grid(); track line.y) {
        <div [class]="styles.line" [style.inset-block-start.%]="line.y"></div>
      }
      <div [class]="styles.area" [style.clip-path]="area()"></div>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" [class]="styles.drawing">
        <polyline [attr.points]="trend()" [class]="styles.trend" />
      </svg>
      @if (best(); as point) {
        <div
          [class]="styles.best"
          [style.inset-inline-start.%]="point.x"
          [style.inset-block-start.%]="point.y"
        ></div>
      }
      @if (pointed(); as point) {
        <div [class]="styles.ruler" [style.inset-inline-start.%]="point.x"></div>
        <div
          [class]="styles.pointed"
          [style.inset-inline-start.%]="point.x"
          [style.inset-block-start.%]="point.y"
        ></div>
        <div
          [class]="styles.value"
          [style.inset-inline-start.%]="point.x"
          [style.translate]="'-' + point.x + '% -8px'"
        >
          {{ format()(point.value) }}
          <span [class]="styles.when">{{ day(point.at) }}</span>
        </div>
      }
    </div>
    <div [class]="styles.time">
      @for (date of dates(); track $index) {
        <span>{{ date }}</span>
      }
    </div>
  `,
})
export class TrendGraph {
  readonly values = input.required<readonly DatedValue[]>();
  readonly caption = input.required<string>();
  readonly format = input.required<(value: number) => string>();
  readonly scale = input.required<(value: number) => string>();
  readonly better = input<'higher' | 'lower'>('higher');
  readonly until = input<IsoTime | null>(null);

  protected readonly pointed = signal<TrendPoint | null>(null);
  private readonly openedAt = Date.now();
  private readonly range = computed(() => {
    const values = this.values().map(({ value }) => value);
    return { low: Math.min(...values), high: Math.max(...values) };
  });
  private readonly span = computed(() => {
    const until = this.until();
    const end = until === null ? this.openedAt : Date.parse(until);
    const first = this.values()[0];
    const start = Math.min(first ? Date.parse(first.at) : end, end - DAY_MS);
    return { start, end };
  });
  protected readonly points = computed((): TrendPoint[] => {
    const { start, end } = this.span();
    return this.values().map(({ at, value }) => ({
      at,
      value,
      x: Math.min(100, ((Date.parse(at) - start) / (end - start)) * 100),
      y: this.height(value),
    }));
  });
  protected readonly best = computed(() => {
    const top = Math.min(...this.points().map(({ y }) => y));
    return this.points().findLast(({ y }) => y === top) ?? null;
  });
  protected readonly grid = computed(() => {
    const { low, high } = this.range();
    if (low === high) return [{ y: 50, label: this.scale()(low) }];
    const labels = GRID.map((y) => {
      const share = this.better() === 'higher' ? 1 - y / 100 : y / 100;
      return this.scale()(low + share * (high - low));
    });
    return GRID.map((y, index) => ({
      y,
      label: labels.indexOf(labels[index]!) === index ? labels[index] : '',
    }));
  });
  protected readonly dates = computed(() => {
    const { start, end } = this.span();
    const middle = end - start > 2 * DAY_MS ? [this.day((start + end) / 2)] : [];
    return [this.day(start), ...middle, this.until() === null ? 'Today' : this.day(end)];
  });
  private readonly steps = computed(() => {
    const points = this.points();
    const last = points.at(-1);
    if (!last) return [];
    return [
      ...points.flatMap(({ x, y }, index) => [
        { x, y: points[index - 1]?.y ?? y },
        { x, y },
      ]),
      { x: 100, y: last.y },
    ];
  });
  protected readonly trend = computed(() =>
    this.steps()
      .map(({ x, y }) => `${x},${y}`)
      .join(' '),
  );
  protected readonly area = computed(() => {
    const steps = this.steps();
    const line = steps.map(({ x, y }) => `${x}% ${y}%`).join(', ');
    return `polygon(${steps[0]?.x ?? 0}% 100%, ${line}, 100% 100%)`;
  });
  protected readonly summary = computed(() => {
    const [first, last, best] = [this.points()[0], this.points().at(-1), this.best()];
    const format = this.format();
    if (!first || !last || !best) return this.caption();
    return `${this.caption()}: from ${format(first.value)} on ${this.day(first.at)} to ${format(last.value)}, best ${format(best.value)}`;
  });

  protected readonly styles = {
    root: css({
      display: 'grid',
      gridTemplateColumns: 'auto minmax(0, 1fr)',
      gridTemplateRows: 'minmax(0, 1fr) auto',
      stageGap: 16,
      flex: '1',
      minH: '[calc(var(--stage) * 190)]',
      maxH: { _wide: '[calc(var(--stage) * 270)]' },
      stagePt: 14,
    }),
    time: css({
      gridColumn: '2',
      display: 'flex',
      justifyContent: 'space-between',
      textStyle: 'galaxy.label',
      color: 'fg.muted',
    }),
    when: css({ opacity: 'inactive' }),
    axis: css({
      pos: 'relative',
      flexShrink: '0',
      stageW: 60,
      textStyle: 'galaxy.label',
      fontVariantNumeric: 'tabular-nums',
      color: 'fg.muted',
    }),
    label: css({ pos: 'absolute', end: '0', translate: '0 -50%' }),
    plot: css({ pos: 'relative', minW: '0', touchAction: 'pan-y' }),
    line: css({
      pos: 'absolute',
      insetX: '0',
      borderBlockStartWidth: 'thin',
      borderBlockStartStyle: 'solid',
      borderColor: 'sky.faint',
    }),
    area: css({
      pos: 'absolute',
      inset: '0',
      bgImage: '[linear-gradient(var(--planet), transparent)]',
      opacity: 'inactive',
    }),
    drawing: css({ pos: 'absolute', inset: '0', w: 'full', h: 'full', overflow: 'visible' }),
    trend: css({
      fill: 'none',
      stroke: '[var(--planet)]',
      strokeWidth: 'heavy',
      strokeLinejoin: 'round',
      strokeLinecap: 'round',
      vectorEffect: 'non-scaling-stroke',
    }),
    best: css(dot),
    pointed: css(dot, { bg: 'fg.default' }),
    ruler: css({
      pos: 'absolute',
      insetY: '0',
      borderStartWidth: 'thin',
      borderInlineStartStyle: 'solid',
      borderColor: 'sky.name',
    }),
    value: css({
      pos: 'absolute',
      insetBlockEnd: 'token(sizes.full)',
      py: '4',
      px: '12',
      rounded: 'full',
      bg: 'fg.default',
      color: 'bg.canvas',
      textStyle: 'galaxy.label',
      fontVariantNumeric: 'tabular-nums',
      whiteSpace: 'nowrap',
      pointerEvents: 'none',
    }),
  };

  protected pointAt(event: PointerEvent): void {
    if (!(event.currentTarget instanceof HTMLElement)) return;
    const { left, width } = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - left) / width) * 100;
    this.pointed.set(this.points().findLast((point) => point.x <= x) ?? this.points()[0] ?? null);
  }

  protected day(time: IsoTime | number): string {
    return new Date(time).toLocaleDateString('en', { month: 'short', day: 'numeric' });
  }

  private height(value: number): number {
    const { low, high } = this.range();
    if (low === high) return 50;
    const share = (value - low) / (high - low);
    return (this.better() === 'higher' ? 1 - share : share) * 100;
  }
}
