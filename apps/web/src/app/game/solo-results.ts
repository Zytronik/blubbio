import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { css } from 'styled-system/css';
import { FormButton } from '../forms/form-button';
import { formatGameTime } from './format-time';
import type { GameResult } from './game-view';

/** After a solo game, on the page of its mode */
@Component({
  selector: 'app-solo-results',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormButton],
  template: `
    <main [class]="styles.main">
      <h1 [class]="styles.title">{{ headline() }}</h1>
      @if (note(); as text) {
        <p [class]="styles.note">{{ text }}</p>
      }
      <dl [class]="styles.stats">
        @for (stat of stats(); track stat.label) {
          <dt [class]="styles.label">{{ stat.label }}</dt>
          <dd [class]="styles.value">{{ stat.value }}</dd>
        }
      </dl>
      <div [class]="styles.actions">
        <button type="button" appButton (click)="again.emit()">Again</button>
        <button type="button" appButton tone="secondary" (click)="closed.emit()">Done</button>
      </div>
    </main>
  `,
})
export class SoloResults {
  readonly result = input.required<GameResult>();
  /** A personal best, a rank, or why nothing was saved */
  readonly note = input<string | null>(null);
  readonly again = output();
  readonly closed = output();

  protected readonly headline = computed(() => {
    const { status, duration } = this.result().summary;
    return status === 'won' ? formatGameTime(duration) : 'Topped out';
  });

  protected readonly stats = computed(() => {
    const { stats } = this.result().summary;
    const { clears, bounceClears } = stats;
    return [
      { label: 'Shots per second', value: stats.shotsPerSecond.toFixed(2) },
      { label: 'Bubbles cleared', value: stats.cleared + stats.dropped },
      { label: 'Shots', value: stats.shots },
      { label: 'Largest clear', value: stats.largestClear },
      {
        label: 'Clears of 3 / 4 / 5+',
        value: `${clears.three} / ${clears.four} / ${clears.fiveOrMore}`,
      },
      {
        label: 'Wall bounce clears of 3 / 4 / 5+',
        value: `${bounceClears.three} / ${bounceClears.four} / ${bounceClears.fiveOrMore}`,
      },
      { label: 'Wall bounces', value: stats.wallBounces },
      { label: 'Best combo', value: stats.maxCombo },
      { label: 'Perfect clears', value: stats.perfectClears },
    ];
  });

  protected readonly styles = {
    main: css({ display: 'flex', flexDir: 'column', gap: 'section', minH: 'screen', p: 'section' }),
    title: css({
      textStyle: 'heading.hero',
      color: 'mode.sprint',
      fontVariantNumeric: 'tabular-nums',
    }),
    note: css({ textStyle: 'body.default' }),
    stats: css({ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: 'field' }),
    label: css({ textStyle: 'body.default', layerStyle: 'muted' }),
    value: css({ textStyle: 'body.label', fontVariantNumeric: 'tabular-nums' }),
    actions: css({ display: 'flex', gap: 'stack' }),
  };
}
