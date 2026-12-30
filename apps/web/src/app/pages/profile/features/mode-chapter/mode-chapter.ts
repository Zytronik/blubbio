import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import type { ProfileGamesMode } from '@blubbio/shared';
import { css, cx } from 'styled-system/css';
import { PLANET_COLORS } from '../../../../core/galaxy/galaxy-page';
import { GAME_MODE_NAMES } from '../../../../core/game/mode-names';
import type { StatRow } from '../../../../core/game/stat-rows';
import { StatList } from '../../../../ui/stat-list/stat-list';
import { type Ranking, RankingPlaces } from '../../../../ui/ranking-places/ranking-places';

export type ChapterMode = Exclude<ProfileGamesMode, 'versus'>;

export const CHAPTER_NAMES: Readonly<Record<ChapterMode, string>> = {
  ...GAME_MODE_NAMES,
  ranked: 'Ranked',
};

const card = css.raw({
  display: 'flex',
  minW: '0',
  bg: 'bg.surface',
  rounded: 'mode',
});

@Component({
  selector: 'app-mode-chapter',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RankingPlaces, StatList],
  host: {
    role: 'tabpanel',
    '[attr.aria-label]': 'names[mode()]',
    '[class]': 'root()',
  },
  template: `
    <div [class]="ranking() ? styles.card : null">
      <div [class]="styles.headline">
        <ng-content select="[slot=headline]" />
      </div>
      @if (ranking(); as ranking) {
        <app-ranking-places [ranking]="ranking" />
      }
    </div>
    <div [class]="styles.numbers">
      <div [class]="styles.trend">
        <div [class]="styles.above">
          @if (caption(); as caption) {
            <p [class]="styles.caption">{{ caption }}</p>
          }
          <ng-content select="[slot=season]" />
        </div>
        <ng-content select="[slot=graph]" />
      </div>
      @if (ranking()) {
        <div [class]="styles.summary">
          <h2 [class]="styles.caption">{{ statsOf() }}</h2>
          <app-stat-list columns="four" [stats]="stats()" />
        </div>
      }
    </div>
    <ng-content />
  `,
})
export class ModeChapter {
  readonly mode = input.required<ChapterMode>();
  readonly ranking = input.required<Ranking | null>();
  readonly caption = input.required<string>();
  readonly statsOf = input.required<string>();
  readonly stats = input.required<readonly StatRow[]>();

  protected readonly names = CHAPTER_NAMES;
  protected readonly root = computed(() =>
    cx(PLANET_COLORS[this.mode()], this.ranking() ? this.styles.chapter : this.styles.empty),
  );

  protected readonly styles = {
    chapter: css({
      display: 'grid',
      stageGap: 24,
      gridTemplateColumns: {
        base: 'minmax(0, 1fr)',
        _wide: 'calc(var(--stage) * 430) minmax(0, 1fr)',
      },
      stageColumnGap: { _wide: 48 },
    }),
    empty: css(card, {
      flexWrap: 'wrap',
      alignItems: 'center',
      justifyContent: 'space-between',
      stageGap: 16,
      stagePt: 28,
      stagePb: 28,
      stagePs: { base: 24, _wide: 40 },
      stagePe: { base: 24, _wide: 40 },
    }),
    card: css(card, {
      flexDir: 'column',
      justifyContent: 'space-between',
      stageGap: 22,
      minH: { _wide: '[calc(var(--stage) * 458)]' },
      stagePt: 26,
      stagePb: 26,
      stagePs: { base: 24, _wide: 40 },
      stagePe: { base: 24, _wide: 40 },
    }),
    headline: css({ display: 'flex', flexDir: 'column', stageGap: 16, minW: '0' }),
    numbers: css({
      display: 'flex',
      flexDir: 'column',
      justifyContent: 'space-between',
      stageGap: 28,
      minW: '0',
    }),
    trend: css({ flex: '1', display: 'flex', flexDir: 'column', stageGap: 12 }),
    summary: css({ display: 'flex', flexDir: 'column', stageGap: 16 }),
    above: css({
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: '16',
      minH: 'control',
    }),
    caption: css({ textStyle: 'galaxy.row', fontWeight: 'bold' }),
  };
}
