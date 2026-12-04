import { ChangeDetectionStrategy, Component, computed, model } from '@angular/core';
import { css } from 'styled-system/css';

// The slider runs from -STEPS to STEPS: speed = 10^(position / STEPS), so 0.1× to 10× with 1× in
// the middle.
const STEPS = 100;
// Close to the middle snaps to 1×.
const SNAP = 6;

let nextSpeedId = 0;

export function formatSpeed(speed: number): string {
  return `${speed < 1 ? speed.toFixed(2) : speed.toFixed(speed % 1 === 0 ? 0 : 2)}×`;
}

@Component({
  selector: 'app-speed-slider',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': 'styles.root' },
  template: `
    <label [for]="id" [class]="styles.label">Speed</label>
    <input
      type="range"
      [id]="id"
      [class]="styles.slider"
      [min]="-steps"
      [max]="steps"
      step="1"
      [value]="position()"
      [attr.aria-valuetext]="text()"
      (input)="set($event)"
    />
    <button
      type="button"
      [class]="styles.value"
      title="Back to 1×"
      [attr.aria-label]="'Speed ' + text() + ', back to 1×'"
      (click)="speed.set(1)"
    >
      {{ text() }}
    </button>
  `,
})
export class SpeedSlider {
  readonly speed = model(1);

  protected readonly id = `speed-${nextSpeedId++}`;
  protected readonly steps = STEPS;
  protected readonly position = computed(() => Math.round(Math.log10(this.speed()) * STEPS));
  protected readonly text = computed(() => formatSpeed(this.speed()));

  protected readonly styles = {
    root: css({ display: 'flex', alignItems: 'center', gap: 'field' }),
    label: css({ textStyle: 'body.small', layerStyle: 'muted' }),
    slider: css({ w: 'slider', accentColor: 'accent.default', cursor: 'pointer' }),
    value: css({
      minW: 'controlSm',
      bg: 'bg.clear',
      border: 'none',
      color: 'fg.default',
      textStyle: 'body.label',
      fontVariantNumeric: 'tabular-nums',
      textAlign: 'end',
      cursor: 'pointer',
      _focusVisible: { layerStyle: 'focusRing' },
    }),
  };

  protected set(event: Event): void {
    if (!(event.target instanceof HTMLInputElement)) return;
    const position = Number(event.target.value);
    const snapped = Math.abs(position) < SNAP ? 0 : position;
    this.speed.set(Math.round(10 ** (snapped / STEPS) * 100) / 100);
  }
}
