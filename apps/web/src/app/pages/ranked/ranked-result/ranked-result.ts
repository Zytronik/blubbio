import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { rankOf, type RankedResult as Result } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { RankedStanding } from '../../../components/ranked-standing/ranked-standing';

// What the last ranked match did to the player's rating and rank
@Component({
  selector: 'app-ranked-result',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RankedStanding],
  host: { '[class]': 'styles.root' },
  template: `
    <p [class]="result().won ? styles.won : styles.lost" role="status">
      {{ result().won ? 'Victory' : 'Defeat' }}
      <span [class]="styles.change">{{ change() }}</span>
    </p>
    @if (rankChange(); as text) {
      <p [class]="styles.rank">{{ text }}</p>
    }
    <app-ranked-standing [standing]="result().after" />
  `,
})
export class RankedResult {
  readonly result = input.required<Result>();

  protected readonly change = computed(() => {
    const { change } = this.result();
    return change >= 0 ? `+${change}` : `${change}`;
  });

  // Only a rank of their own counts: a provisional one is a guess.
  protected readonly rankChange = computed(() => {
    const { before, after } = this.result();
    if (after.provisional || before.rank === after.rank) return null;
    const name = rankOf(after.rank).name;
    if (before.provisional) return `Ranked at ${name}`;
    return after.rating > before.rating ? `Up to ${name}` : `Down to ${name}`;
  });

  protected readonly styles = {
    root: css({ display: 'flex', flexDir: 'column', gap: 'stack' }),
    won: css({ textStyle: 'heading.screen', color: 'status.success' }),
    lost: css({ textStyle: 'heading.screen', color: 'status.error' }),
    change: css({ textStyle: 'heading.sub' }),
    rank: css({ textStyle: 'body.label', color: 'mode.ranked' }),
  };
}
