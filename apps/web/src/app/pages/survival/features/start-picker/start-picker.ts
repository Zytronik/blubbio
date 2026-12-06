import { ChangeDetectionStrategy, Component, computed, input, model } from '@angular/core';
import type { GameSettings, Level } from '@blubbio/game';
import { css } from 'styled-system/css';
import { type ToggleOption, ToggleGroup } from '../../../../features/toggle-group/toggle-group';
import { formatClock } from '../../../../core/game/format-time';

const SECONDS = new Intl.NumberFormat('en', { maximumFractionDigits: 1 });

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
  imports: [ToggleGroup],
  template: `
    <section [class]="styles.root" aria-labelledby="start-picker">
      <h2 id="start-picker" [class]="styles.heading">Start at</h2>
      <app-toggle-group
        labelledBy="start-picker"
        [options]="choices()"
        (toggled)="selected.set($event)"
      />
      <p [class]="styles.about" aria-live="polite">{{ about() }}</p>
    </section>
  `,
})
export class StartPicker {
  // The variant's settings: its levels and the head starts it offers
  readonly settings = input.required<GameSettings>();
  // ms into the levels
  readonly selected = model(0);

  protected readonly choices = computed((): ToggleOption<number>[] =>
    [0, ...this.settings().headStarts].map((at) => ({
      id: at,
      label: formatClock(at),
      on: at === this.selected(),
      disabled: false,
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
    about: css({ textStyle: 'body.default', layerStyle: 'muted' }),
  };
}
