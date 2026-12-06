import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, model, output } from '@angular/core';
import { css } from 'styled-system/css';
import { FormButton } from '../../../../ui/form-button/form-button';
import { SliderField } from '../../../../features/slider-field/slider-field';

export type ReplayCommand = 'back' | 'previous' | 'toggle' | 'next' | 'forward';

interface Control {
  command: ReplayCommand;
  label: string;
  keys: string;
  // SVG paths in a 24 × 24 box
  icon: string;
}

// Which rounds there are to move to, for a match of several
interface RoundSteps {
  previous: boolean;
  next: boolean;
}

interface RoundControl {
  direction: -1 | 1;
  label: string;
  keys: string;
  icon: string;
}

const PLAY = 'M8 5v14l11-7z';
const PAUSE = 'M6 5h4v14H6zM14 5h4v14h-4z';

const CONTROLS: readonly Control[] = [
  { command: 'back', label: '5 s back', keys: 'J', icon: 'M11 18V6l-8.5 6zm.5-6 8.5 6V6z' },
  {
    command: 'previous',
    label: 'Previous shot or garbage',
    keys: '←',
    icon: 'M6 6h2v12H6zm3.5 6 8.5 6V6z',
  },
  { command: 'toggle', label: 'Play', keys: 'Space / K', icon: PLAY },
  {
    command: 'next',
    label: 'Next shot or garbage',
    keys: '→',
    icon: 'M16 6h2v12h-2zM6 18l8.5-6L6 6z',
  },
  { command: 'forward', label: '5 s forward', keys: 'L', icon: 'M4 18l8.5-6L4 6zm9-12v12l8.5-6z' },
];

// Arced arrows, outside the buttons that move within a round
const PREVIOUS_ROUND: RoundControl = {
  direction: -1,
  label: 'Previous round',
  keys: 'Shift+P',
  icon: 'M12.5 8c-2.65 0-5.05.99-6.9 2.6L2 7v9h9l-3.62-3.62c1.39-1.16 3.16-1.88 5.12-1.88 3.54 0 6.55 2.31 7.6 5.5l2.37-.78C21.08 11.03 17.15 8 12.5 8z',
};
const NEXT_ROUND: RoundControl = {
  direction: 1,
  label: 'Next round',
  keys: 'Shift+N',
  icon: 'M18.4 10.6C16.55 8.99 14.15 8 11.5 8c-4.65 0-8.58 3.03-9.96 7.22L3.9 16c1.05-3.19 4.05-5.5 7.6-5.5 1.95 0 3.73.72 5.12 1.88L13 16h9V7l-3.6 3.6z',
};
// A list with a play mark: on to what comes next
const AUTOPLAY_ICON = 'M3 10h11v2H3zm0-4h11v2H3zm0 8h7v2H3zm13-1v8l6-4z';

// The speed slider runs from -SPEED_STEPS to SPEED_STEPS: speed = 10^(position / SPEED_STEPS), so
// 0.1× to 10× with 1× in the middle, where it snaps from SPEED_SNAP steps away.
const SPEED_STEPS = 100;
const SPEED_SNAP = 6;

function speedAt(position: number): number {
  const snapped = Math.abs(position) < SPEED_SNAP ? 0 : position;
  return Math.round(10 ** (snapped / SPEED_STEPS) * 100) / 100;
}

function formatSpeed(speed: number): string {
  return `${speed < 1 ? speed.toFixed(2) : speed.toFixed(speed % 1 === 0 ? 0 : 2)}×`;
}

// The replay's transport bar: the time, the buttons in the middle, the speed on the right. Each
// button's hover text names its key.
@Component({
  selector: 'app-replay-controls',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, FormButton, SliderField],
  host: { '[class]': 'styles.root' },
  template: `
    <span [class]="styles.time">{{ time() }}</span>
    <div [class]="styles.buttons">
      @if (rounds(); as steps) {
        <ng-container
          *ngTemplateOutlet="round; context: { $implicit: previousRound, enabled: steps.previous }"
        />
      }
      @for (control of controls(); track control.command) {
        <button
          type="button"
          appButton
          [tone]="control.command === 'toggle' ? 'primary' : 'ghost'"
          size="sm"
          [title]="control.label + ' (' + control.keys + ')'"
          [attr.aria-label]="control.label"
          [attr.aria-keyshortcuts]="control.keys"
          [disabled]="disabled()"
          (click)="command.emit(control.command)"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" [class]="styles.icon">
            <path [attr.d]="control.icon" />
          </svg>
        </button>
      }
      @if (rounds(); as steps) {
        <ng-container
          *ngTemplateOutlet="round; context: { $implicit: nextRound, enabled: steps.next }"
        />
        <span [class]="styles.apart">
          <button
            type="button"
            appButton
            [tone]="autoplay() ? 'secondary' : 'ghost'"
            size="sm"
            [title]="'Play on into the next round: ' + (autoplay() ? 'on' : 'off')"
            aria-label="Play on into the next round"
            [attr.aria-pressed]="autoplay()"
            (click)="autoplay.set(!autoplay())"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" [class]="styles.icon">
              <path [attr.d]="autoplayIcon" />
            </svg>
          </button>
        </span>
      }
    </div>
    <ng-template #round let-control let-enabled="enabled">
      <button
        type="button"
        appButton
        tone="ghost"
        size="sm"
        [title]="control.label + ' (' + control.keys + ')'"
        [attr.aria-label]="control.label"
        [attr.aria-keyshortcuts]="control.keys"
        [disabled]="disabled() || !enabled"
        (click)="roundStep.emit(control.direction)"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" [class]="styles.icon">
          <path [attr.d]="control.icon" />
        </svg>
      </button>
    </ng-template>
    <div [class]="styles.speed" title="Slower or faster (&lt; / &gt;)">
      <app-slider-field
        [inline]="true"
        label="Speed"
        [min]="-speedSteps"
        [max]="speedSteps"
        [defaultValue]="0"
        [format]="speedText"
        [value]="speedPosition()"
        (valueChange)="setSpeed($event)"
      />
    </div>
  `,
})
export class ReplayControls {
  readonly playing = input(false);
  readonly disabled = input(false);
  // "0:12.345 / 0:45.000"
  readonly time = input.required<string>();
  readonly speed = model(1);

  protected readonly speedSteps = SPEED_STEPS;
  protected readonly speedPosition = computed(() =>
    Math.round(Math.log10(this.speed()) * SPEED_STEPS),
  );
  protected readonly speedText = (position: number): string => formatSpeed(speedAt(position));
  // Null for a game of one round: no round buttons
  readonly rounds = input<RoundSteps | null>(null);
  // Whether a round played to its end goes on into the next
  readonly autoplay = model(true);
  readonly command = output<ReplayCommand>();
  readonly roundStep = output<-1 | 1>();

  protected readonly previousRound = PREVIOUS_ROUND;
  protected readonly nextRound = NEXT_ROUND;
  protected readonly autoplayIcon = AUTOPLAY_ICON;

  protected readonly controls = computed(() =>
    CONTROLS.map((control) =>
      control.command === 'toggle' && this.playing()
        ? { ...control, label: 'Pause', icon: PAUSE }
        : control,
    ),
  );

  protected readonly styles = {
    root: css({
      display: 'grid',
      gridTemplateColumns: { base: 'auto 1fr', md: '1fr auto 1fr' },
      gridTemplateAreas: { base: '"buttons buttons" "time speed"', md: '"time buttons speed"' },
      alignItems: 'center',
      gap: 'stack',
    }),
    time: css({
      gridArea: 'time',
      textStyle: 'body.label',
      fontVariantNumeric: 'tabular-nums',
      whiteSpace: 'nowrap',
    }),
    buttons: css({ gridArea: 'buttons', display: 'flex', justifyContent: 'center', gap: 'field' }),
    icon: css({ w: 'icon', h: 'icon', fill: 'currentColor' }),
    // Apart from the buttons that move: it changes how playing ends.
    apart: css({ display: 'flex', ps: 'stack' }),
    speed: css({ gridArea: 'speed', justifySelf: 'end' }),
  };

  protected setSpeed(position: number): void {
    this.speed.set(speedAt(position));
  }
}
