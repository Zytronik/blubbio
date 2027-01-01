import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RANKS, type RankedStanding, rankProgress } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { RankBadge } from '../../../../ui/rank-badge/rank-badge';
import { PLACES, climbsTo } from './climb';

const FIRST_STAR_MS = 300;
const BETWEEN_STARS_MS = 45;
const NOT_STARTED = -1;

const lines = css.raw({ w: 'full', h: 'full', overflow: 'visible' });
const star = css.raw({
  pos: 'absolute',
  start: { base: 'var(--x-small)', _wide: 'var(--x)' },
  insetBlockStart: { base: 'var(--y-small)', _wide: 'var(--y)' },
  w: { base: '[var(--size-small)]', _wide: '[var(--size)]' },
  h: { base: '[var(--size-small)]', _wide: '[var(--size)]' },
  transform: 'translate(-50%, -50%)',
});
const moon = css.raw({ w: 'full', h: 'full', rounded: 'full', animationStyle: 'pop' });

@Component({
  selector: 'app-rank-climb',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RankBadge],
  host: { '[class]': 'styles.root' },
  template: `
    @for (climb of climbs(); track climb.shape) {
      <div aria-hidden="true" [class]="styles[climb.shape]">
        <svg [attr.viewBox]="climb.viewBox" [class]="styles.lines">
          <polyline [attr.points]="climb.ahead" stroke-width="2" [class]="styles.ahead" />
          <polyline [attr.points]="climb.climbed" stroke-width="3" [class]="styles.climbed" />
        </svg>
      </div>
    }
    <ol role="list" aria-label="Ranks" [class]="styles.ranks">
      @for (rank of ranks; track rank.id) {
        @let here = $index === place();
        <li
          [class]="here ? styles.here : styles.star"
          [style]="places[$index]"
          [style.--after]="after($index)"
          [attr.aria-current]="here || null"
        >
          <div [class]="here ? styles.yours : styles.moon">
            <app-rank-badge size="full" [rank]="rank.id" [ahead]="$index > place()" />
          </div>
        </li>
      }
    </ol>
  `,
})
export class RankClimb {
  readonly standing = input.required<RankedStanding | null>();

  protected readonly ranks = RANKS;
  protected readonly places = PLACES;
  protected readonly place = computed(() => {
    const standing = this.standing();
    if (!standing || standing.unranked) return NOT_STARTED;
    return RANKS.findIndex(({ id }) => id === standing.rank);
  });
  protected readonly climbs = computed(() => {
    const standing = this.standing();
    const place = this.place();
    const onTheWay = standing?.next && place !== NOT_STARTED ? rankProgress(standing) : 0;
    return climbsTo(place + onTheWay);
  });

  protected readonly styles = {
    root: css({
      display: 'block',
      pos: { base: 'relative', _wide: 'absolute' },
      insetBlockStart: { _wide: '0' },
      start: { _wide: '0' },
      stageW: { base: 350 },
      w: { _wide: 'stageWidth' },
      stageH: { base: 200 },
      h: { _wide: 'stage' },
      pointerEvents: 'none',
      flexShrink: '0',
    }),
    wide: css({
      display: { base: 'none', _wide: 'block' },
      pos: 'absolute',
      inset: '0',
      animationStyle: 'unfold',
      '--unfolds': '700ms',
    }),
    narrow: css({
      display: { base: 'block', _wide: 'none' },
      pos: 'absolute',
      inset: '0',
      animationStyle: 'unfold',
      '--unfolds': '700ms',
    }),
    lines: css(lines),
    ahead: css({ fill: 'none', stroke: 'sky.line', strokeDasharray: '6 6' }),
    climbed: css({ fill: 'none', stroke: 'sky.star' }),
    ranks: css({ pos: 'absolute', inset: '0' }),
    star: css(star),
    here: css(star, { zIndex: 'raised' }),
    moon: css(moon),
    yours: css(moon, {
      layerStyle: 'planetRing',
      '--sizes-hard-shadow': { base: '6px', _wide: 'calc(var(--stage) * 11)' },
      '--planet': '{colors.sky.star}',
    }),
  };

  protected after(index: number): string {
    return `${FIRST_STAR_MS + index * BETWEEN_STARS_MS}ms`;
  }
}
