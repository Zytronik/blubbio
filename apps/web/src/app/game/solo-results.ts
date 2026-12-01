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
  readonly again = output();
  readonly closed = output();

  protected readonly headline = computed(() => {
    const { status, time } = this.result();
    return status === 'won' ? formatGameTime(time) : 'Topped out';
  });

  protected readonly stats = computed(() => {
    const { time, stats } = this.result();
    return [
      { label: 'Bubbles cleared', value: stats.cleared },
      { label: 'Shots', value: stats.shots },
      {
        label: 'Shots per second',
        value: time > 0 ? ((stats.shots * 1000) / time).toFixed(2) : '0.00',
      },
      { label: 'Wall bounce clears', value: stats.wallBounceClears },
      { label: 'Best combo', value: stats.maxCombo },
    ];
  });

  protected readonly styles = {
    main: css({ display: 'flex', flexDir: 'column', gap: 'section', minH: 'screen', p: 'section' }),
    title: css({
      textStyle: 'heading.hero',
      color: 'mode.sprint',
      fontVariantNumeric: 'tabular-nums',
    }),
    stats: css({ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: 'field' }),
    label: css({ textStyle: 'body.default', layerStyle: 'muted' }),
    value: css({ textStyle: 'body.label', fontVariantNumeric: 'tabular-nums' }),
    actions: css({ display: 'flex', gap: 'stack' }),
  };
}
