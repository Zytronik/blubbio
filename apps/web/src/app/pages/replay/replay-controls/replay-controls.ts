import { ChangeDetectionStrategy, Component, computed, input, model, output } from '@angular/core';
import { css } from 'styled-system/css';
import { FormButton } from '../../../components/form-button/form-button';
import { SpeedSlider } from '../speed-slider/speed-slider';

export type ReplayCommand = 'back' | 'previous' | 'toggle' | 'next' | 'forward';

interface Control {
  command: ReplayCommand;
  label: string;
  keys: string;
  // SVG paths in a 24 × 24 box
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

// The replay's transport bar: the time, the buttons in the middle, the speed on the right. Each
// button's hover text names its key.
@Component({
  selector: 'app-replay-controls',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormButton, SpeedSlider],
  host: { '[class]': 'styles.root' },
  template: `
    <span [class]="styles.time">{{ time() }}</span>
    <div [class]="styles.buttons">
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
    </div>
    <div [class]="styles.speed" title="Slower or faster (&lt; / &gt;)">
      <app-speed-slider [(speed)]="speed" />
    </div>
  `,
})
export class ReplayControls {
  readonly playing = input(false);
  readonly disabled = input(false);
  // "0:12.345 / 0:45.000"
  readonly time = input.required<string>();
  readonly speed = model(1);
  readonly command = output<ReplayCommand>();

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
    speed: css({ gridArea: 'speed', justifySelf: 'end' }),
  };
}
