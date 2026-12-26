import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import type { RankId } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { rankColor } from '../../../../core/ranked/rank-color';
import { Ball } from '../../../../ui/ball/ball';

@Component({
  selector: 'app-player-moon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Ball],
  host: { '[class]': 'styles.root', 'aria-hidden': 'true' },
  template: `
    @if (color(); as color) {
      <app-ball [class]="color" />
    } @else {
      <svg viewBox="0 0 100 100" [class]="styles.ring">
        <circle cx="50" cy="50" r="42" stroke-width="16" />
      </svg>
    }
  `,
})
export class PlayerMoon {
  readonly rank = input.required<RankId | null>();

  protected readonly color = computed(() => {
    const rank = this.rank();
    return rank && rankColor(rank);
  });
  protected readonly styles = {
    root: css({ display: 'block', w: 'full', h: 'full' }),
    ring: css({ display: 'block', w: 'full', h: 'full', fill: 'bg.canvas', stroke: 'sky.star' }),
  };
}
