import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { type DatedValue, type RankedStats, paceOf, rankProgress } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { formatPoints } from '../../../../core/game/format-result';
import { formatPlaytime } from '../../../../core/game/format-time';
import type { StatRow } from '../../../../core/game/stat-rows';
import { averageApm, averageBps, winRate } from '../../../../core/ranked/ranked-stats';
import { Elo } from '../../../../ui/elo/elo';
import { RankBadge } from '../../../../ui/rank-badge/rank-badge';
import type { Ranking } from '../../../../ui/ranking-places/ranking-places';
import { StatList } from '../../../../ui/stat-list/stat-list';
import { TrendGraph } from '../../../../ui/trend-graph/trend-graph';
import { ChapterGames } from '../chapter-games/chapter-games';
import { ModeChapter } from '../mode-chapter/mode-chapter';

function streakText(streak: number): string {
  if (streak === 0) return '–';
  return `${Math.abs(streak)} ${streak > 0 ? 'won' : 'lost'}`;
}

interface Graph {
  values: readonly DatedValue[];
  caption: string;
  better: 'higher' | 'lower';
  format: (value: number) => string;
  scale: (value: number) => string;
}

const rounded = (rating: number): string => String(Math.round(rating));
const hashed = (place: number): string => `#${formatPoints(place)}`;

const PLACE_GRAPH: Omit<Graph, 'values'> = {
  caption: 'Global place over time',
  better: 'lower',
  format: hashed,
  scale: (place) => (Number.isInteger(place) ? hashed(place) : ''),
};
const RATING_GRAPH: Omit<Graph, 'values'> = {
  caption: 'Elo over time',
  better: 'higher',
  format: rounded,
  scale: rounded,
};

@Component({
  selector: 'app-ranked-chapter',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ChapterGames, Elo, ModeChapter, RankBadge, StatList, TrendGraph],
  template: `
    @let shown = standing();
    <app-mode-chapter
      mode="ranked"
      [ranking]="ranking()"
      [caption]="graph()?.caption ?? ''"
      statsOf="All matches"
      [stats]="rows()"
    >
      @if (shown) {
        <div slot="headline" [class]="styles.headline">
          @if (shown.unranked) {
            <p [class]="styles.rating">Unranked</p>
            <p [class]="styles.quiet">
              @if (shown.wasRanked) {
                Probably around <app-rank-badge size="inline" [rank]="shown.rank" />
              } @else {
                A few more matches give a rank.
              }
            </p>
          } @else {
            <div [class]="styles.rank">
              <div [class]="styles.badge"><app-rank-badge size="full" [rank]="shown.rank" /></div>
              <p [class]="styles.rating"><app-elo look="headline" [of]="shown" /></p>
            </div>
            <div [class]="styles.climb">
              <div
                role="progressbar"
                [attr.aria-label]="shown.next ? 'On the way to the next rank' : 'On the way to #1'"
                aria-valuemin="0"
                aria-valuemax="100"
                [attr.aria-valuenow]="percent()"
                [class]="styles.track"
              >
                <div [class]="styles.fill" [style.inline-size.%]="percent()"></div>
              </div>
              <p [class]="styles.quiet">
                @if (shown.next; as next) {
                  {{ next.at - shown.rating }} Elo to
                  <app-rank-badge size="inline" [rank]="next.rank" />
                } @else if (toLeader() > 0) {
                  {{ toLeader() }} Elo to #1
                } @else {
                  Highest Elo of all
                }
              </p>
            </div>
          }
          <app-stat-list columns="three" [stats]="record()" />
        </div>
      } @else {
        <p slot="headline" [class]="styles.quiet">No ranked matches yet.</p>
      }
      @if (graph(); as graph) {
        <app-trend-graph
          slot="graph"
          [values]="graph.values"
          [caption]="graph.caption"
          [better]="graph.better"
          [format]="graph.format"
          [scale]="graph.scale"
        />
      }
      @if (shown) {
        <app-chapter-games
          [username]="username()"
          [history]="{ mode: 'ranked', rating: shown.rating, ratedAt: ratedAt() }"
          [class]="styles.games"
        />
      }
    </app-mode-chapter>
  `,
})
export class RankedChapter {
  readonly username = input.required<string>();
  readonly stats = input.required<RankedStats>();
  readonly ranking = input.required<Ranking | null>();

  protected readonly standing = computed(() => this.stats().standing);
  protected readonly ratedAt = computed(() => this.stats().ratings.at(-1)?.at ?? null);
  protected readonly percent = computed(() => {
    const standing = this.standing();
    return standing ? Math.round(rankProgress(standing, this.stats().leader) * 100) : 0;
  });
  protected readonly toLeader = computed(
    () => (this.stats().leader ?? 0) - (this.standing()?.rating ?? 0),
  );
  protected readonly graph = computed((): Graph | null => {
    const { places, ratings } = this.stats();
    if (places.length > 0) return { ...PLACE_GRAPH, values: places };
    return ratings.length > 0 ? { ...RATING_GRAPH, values: ratings } : null;
  });
  protected readonly record = computed((): StatRow[] => {
    const standing = this.standing();
    if (!standing) return [];
    const { highest, streak } = this.stats();
    return [
      { label: 'Win rate', value: winRate(standing) },
      { label: 'Streak', value: streakText(streak) },
      { label: 'Highest Elo', value: highest ?? '–' },
    ];
  });
  protected readonly rows = computed((): StatRow[] => {
    const standing = this.standing();
    if (!standing) return [];
    const { totals } = this.stats();
    const pace = paceOf(totals);
    return [
      { label: 'Matches', value: formatPoints(standing.played) },
      { label: 'BPS', value: averageBps(pace) },
      { label: 'APM', value: averageApm(pace) },
      { label: 'Best combo', value: totals.maxCombo },
      { label: 'Time played', value: formatPlaytime(totals.playtimeMs) },
      { label: 'Wall bounces', value: formatPoints(totals.wallBounces) },
      { label: 'Largest clear', value: totals.largestClear },
      { label: 'Perfect clears', value: formatPoints(totals.perfectClears) },
    ];
  });

  protected readonly styles = {
    headline: css({ display: 'flex', flexDir: 'column', stageGap: 22 }),
    rank: css({ display: 'flex', alignItems: 'center', stageGap: 34, stagePt: 14, stagePs: 14 }),
    badge: css({ flexShrink: '0', stageW: 84, stageH: 84 }),
    rating: css({ minW: '0', textStyle: 'galaxy.card', fontVariantNumeric: 'tabular-nums' }),
    quiet: css({ textStyle: 'galaxy.row', fontWeight: 'bold', color: 'fg.muted' }),
    climb: css({ display: 'flex', flexDir: 'column', stageGap: 10, stagePt: 8 }),
    track: css({ h: '12', bg: 'sky.faint', rounded: 'full', overflow: 'hidden' }),
    fill: css({ h: 'full', bg: '[var(--planet)]', rounded: 'full' }),
    games: css({ gridColumn: '1 / -1', minW: '0' }),
  };
}
