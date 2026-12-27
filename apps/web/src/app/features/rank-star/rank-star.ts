import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import type { RankId } from '@blubbio/shared';
import { css, cx } from 'styled-system/css';
import { inkOnRank, rankColor } from '../../core/ranked/rank-color';
import { Ball } from '../../ui/ball/ball';
import { RankBadge } from '../../ui/rank-badge/rank-badge';

const layer = css.raw({ gridArea: '1 / 1' });
const letter = css.raw(layer, { pos: 'relative', w: '2/3', h: '2/3' });

@Component({
  selector: 'app-rank-star',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Ball, RankBadge],
  host: { '[class]': 'styles.root' },
  template: `
    @if (reached()) {
      <app-ball underText [class]="color()" />
    } @else {
      <svg viewBox="0 0 100 100" aria-hidden="true" [class]="styles.ahead">
        <circle cx="50" cy="50" r="47" stroke-width="5" />
      </svg>
    }
    <app-rank-badge onItsColor size="full" [rank]="rank()" [class]="ink()" />
  `,
})
export class RankStar {
  readonly rank = input.required<RankId>();
  readonly reached = input(true);

  protected readonly color = computed(() => cx(this.styles.ball, rankColor(this.rank())));
  protected readonly ink = computed(() => {
    if (!this.reached()) return this.styles.faint;
    return inkOnRank(this.rank()) ? this.styles.inInk : this.styles.inLight;
  });

  protected readonly styles = {
    root: css({ display: 'grid', placeItems: 'center', w: 'full', h: 'full' }),
    ball: css(layer),
    ahead: css(layer, { w: 'full', h: 'full', fill: 'bg.canvas', stroke: 'sky.name' }),
    inInk: css(letter, { color: 'sky.ink' }),
    inLight: css(letter, { color: 'sky.star' }),
    faint: css(letter, { color: 'sky.name' }),
  };
}
