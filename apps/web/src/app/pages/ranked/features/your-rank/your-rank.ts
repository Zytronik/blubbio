import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import type { OwnRankedStanding, RankedResult } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { averageApm, averageBps, winRate } from '../../../../core/ranked/ranked-stats';
import { RankStar } from '../../../../features/rank-star/rank-star';
import { RankBadge } from '../../../../ui/rank-badge/rank-badge';

const headline = css.raw({ textStyle: 'galaxy.section' });

@Component({
  selector: 'app-your-rank',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RankBadge, RankStar],
  host: { role: 'region', 'aria-label': 'Your rank', '[class]': 'styles.root' },
  template: `
    @let shown = standing();
    <div [class]="styles.head">
      @if (!shown.unranked) {
        <div [class]="styles.star"><app-rank-star [rank]="shown.rank" /></div>
      }
      <div [class]="styles.words">
        <div [class]="styles.line">
          <p [class]="styles.rating">{{ shown.unranked ? 'unranked' : shown.rating }}</p>
          @if (result(); as result) {
            <p role="status" [class]="result.won ? styles.won : styles.lost">
              {{ result.won ? 'Victory' : 'Defeat' }} {{ signed(result.change) }}
            </p>
          }
        </div>
        @if (moved(); as moved) {
          <p [class]="styles.moved">
            {{ moved }} <app-rank-badge size="inline" [rank]="shown.rank" />
          </p>
        }
        @if (shown.unranked) {
          <p [class]="styles.untilRanked">
            @if (shown.wasRanked) {
              Probably around <app-rank-badge size="inline" [rank]="shown.rank" />. A few matches
              bring your rank back.
            } @else {
              A few more matches give you a rank.
            }
          </p>
        }
      </div>
    </div>
    <dl [class]="styles.stats">
      @for (stat of stats(); track stat.name) {
        <div [class]="styles.stat">
          <dt [class]="styles.name">{{ stat.name }}</dt>
          <dd [class]="styles.value">{{ stat.value }}</dd>
        </div>
      }
    </dl>
  `,
})
export class YourRank {
  readonly standing = input.required<OwnRankedStanding>();
  readonly result = input<RankedResult | null>(null);

  protected readonly stats = computed(() => {
    const standing = this.standing();
    const { globalPlace, nationalPlace } = standing;
    return [
      ...(globalPlace === null ? [] : [{ name: 'Global', value: `#${globalPlace}` }]),
      ...(nationalPlace === null ? [] : [{ name: 'National', value: `#${nationalPlace}` }]),
      { name: 'Winrate', value: winRate(standing) },
      { name: 'BPS', value: averageBps(standing) },
      { name: 'APM', value: averageApm(standing) },
    ];
  });
  protected readonly moved = computed(() => {
    const result = this.result();
    if (!result) return null;
    const { before, after } = result;
    if (after.unranked || (!before.unranked && before.rank === after.rank)) return null;
    if (before.unranked) return 'Ranked at';
    return after.rating > before.rating ? 'Up to' : 'Down to';
  });

  protected signed(change: number): string {
    return change >= 0 ? `+${change}` : `−${-change}`;
  }

  protected readonly styles = {
    root: css({
      display: 'flex',
      flexDir: 'column',
      stageGap: { base: 12, _wide: 8 },
      animationStyle: 'rise',
      after: 400,
    }),
    won: css(headline, { color: 'status.success' }),
    lost: css(headline, { color: 'status.error' }),
    head: css({ display: 'flex', alignItems: 'center', stageGap: { base: 12, _wide: 14 } }),
    star: css({
      flexShrink: '0',
      stageW: { base: 60, _wide: 78 },
      stageH: { base: 60, _wide: 78 },
    }),
    line: css({ display: 'flex', alignItems: 'baseline', flexWrap: 'wrap', columnGap: '8' }),
    words: css({ display: 'flex', flexDir: 'column', stageGap: 4, minW: '0' }),
    rating: css({
      textStyle: { base: 'galaxy.heading', _wide: 'galaxy.title' },
      fontVariantNumeric: 'tabular-nums',
    }),
    moved: css({ textStyle: 'galaxy.label' }),
    untilRanked: css({ textStyle: 'galaxy.label', layerStyle: 'muted' }),
    stats: css({
      display: 'flex',
      flexWrap: 'wrap',
      rowGap: '8',
      stageColumnGap: { base: 20, _wide: 18 },
    }),
    stat: css({ display: 'flex', flexDir: 'column', whiteSpace: 'nowrap' }),
    name: css({ textStyle: 'galaxy.detail', layerStyle: 'muted' }),
    value: css({ textStyle: 'galaxy.section', fontVariantNumeric: 'tabular-nums' }),
  };
}
