import { ChangeDetectionStrategy, Component, computed, input, model } from '@angular/core';
import type { GameSettings, Level } from '@blubbio/game';
import { css } from 'styled-system/css';
import { FormButton } from '../../../components/form-button/form-button';
import { formatClock } from '../../../core/game/format-time';

const SECONDS = new Intl.NumberFormat('en', { maximumFractionDigits: 1 });

interface StartChoice {
  at: number;
  label: string;
  on: boolean;
}

// What a run starting there plays first: "2 rows every 3 s, worst rows."
function describe(level: Level): string {
  const rows = level.pushRows === 1 ? 'A row' : `${level.pushRows} rows`;
  const pushes =
    level.pushEvery === null
      ? 'No rows pushed'
      : `${rows} every ${SECONDS.format(level.pushEvery / 1000)} s`;
  return `${pushes}, ${level.messiness} rows.`;
}

// Where on the levels a run starts: from the start, or one of the head starts the variant offers
@Component({
  selector: 'app-start-picker',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormButton],
  template: `
    <section [class]="styles.root" aria-labelledby="start-picker">
      <h2 id="start-picker" [class]="styles.heading">Start at</h2>
      <div [class]="styles.list">
        @for (start of choices(); track start.at) {
          <button
            type="button"
            appButton
            size="sm"
            [tone]="start.on ? 'primary' : 'secondary'"
            [attr.aria-pressed]="start.on"
            (click)="selected.set(start.at)"
          >
            {{ start.label }}
          </button>
        }
      </div>
      <p [class]="styles.about" aria-live="polite">{{ about() }}</p>
    </section>
  `,
})
export class StartPicker {
  // The variant's settings: its levels and the head starts it offers
  readonly settings = input.required<GameSettings>();
  // ms into the levels
  readonly selected = model(0);

  protected readonly choices = computed((): StartChoice[] =>
    [0, ...this.settings().headStarts].map((at) => ({
      at,
      label: formatClock(at),
      on: at === this.selected(),
    })),
  );
  protected readonly about = computed(() => {
    // Each head start begins a level.
    const level = this.settings().levels.find(({ from }) => from === this.selected());
    return level ? describe(level) : '';
  });

  protected readonly styles = {
    root: css({ display: 'flex', flexDir: 'column', gap: 'stack' }),
    heading: css({ textStyle: 'heading.sub' }),
    list: css({ display: 'flex', flexWrap: 'wrap', gap: 'field' }),
    about: css({ textStyle: 'body.default', layerStyle: 'muted' }),
  };
}
