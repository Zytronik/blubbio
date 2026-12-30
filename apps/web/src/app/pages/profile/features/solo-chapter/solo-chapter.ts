import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  resource,
  signal,
} from '@angular/core';
import { type SoloMode, type SoloStats, SOLO_RANKING, countCleared, paceOf } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { loaded } from '../../../../core/api/loaded';
import { toastLoadErrors } from '../../../../core/api/toast-load-errors';
import { formatPoints, formatResult } from '../../../../core/game/format-result';
import { formatClock, formatPlaytime } from '../../../../core/game/format-time';
import { GameSettingsApiService } from '../../../../core/game/game-settings-api.service';
import type { StatRow } from '../../../../core/game/stat-rows';
import { flag } from '../../../../core/pending/pending';
import { ProfileService } from '../../../../core/profiles/profile.service';
import { averageBps } from '../../../../core/ranked/ranked-stats';
import { ToastStore } from '../../../../core/toasts/toast.store';
import { StatList } from '../../../../ui/stat-list/stat-list';
import { TextSelect } from '../../../../ui/text-select/text-select';
import { WatchLink } from '../../../../ui/watch-link/watch-link';
import { TrendGraph } from '../../../../ui/trend-graph/trend-graph';
import { ChapterGames } from '../chapter-games/chapter-games';
import { CHAPTER_NAMES, ModeChapter } from '../mode-chapter/mode-chapter';

const COMPACT = new Intl.NumberFormat('en', { notation: 'compact' });

@Component({
  selector: 'app-solo-chapter',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ChapterGames, ModeChapter, StatList, TextSelect, TrendGraph, WatchLink],
  template: `
    @let best = shown().best;
    <app-mode-chapter
      [mode]="mode()"
      [ranking]="best"
      [caption]="caption()"
      statsOf="All runs"
      [stats]="rows()"
    >
      @if (best) {
        <div slot="headline" [class]="styles.best">
          <p [class]="styles.result">{{ format()(best.result) }}</p>
          <p [class]="styles.when">
            @if (best.replayGameId) {
              <app-watch-link [gameId]="best.replayGameId" [what]="'the best ' + name() + ' run'" />
            }
            Best run, {{ date(best.achievedAt) }}
          </p>
          <app-stat-list columns="three" [stats]="bestRows()" />
        </div>
      } @else {
        <p slot="headline" [class]="styles.none">No runs yet.</p>
      }
      @if (best) {
        <app-trend-graph
          slot="graph"
          [values]="shown().records"
          [until]="until()"
          [better]="better()"
          [caption]="caption()"
          [format]="format()"
          [scale]="scale()"
        />
      }
      @if (seasonOptions(); as options) {
        <app-text-select
          slot="season"
          [label]="name() + ' season'"
          [outlined]="true"
          [options]="options"
          [pending]="loading()"
          [selected]="picked()"
          (selectedChange)="pick($event)"
        />
      }
      @if (best) {
        <app-chapter-games
          [username]="username()"
          [history]="{ mode: mode(), season: shown().season, bestAt: best.achievedAt }"
          [class]="styles.games"
        />
      }
    </app-mode-chapter>
  `,
})
export class SoloChapter {
  readonly username = input.required<string>();
  readonly mode = input.required<SoloMode>();
  readonly stats = input.required<SoloStats>();

  private readonly profiles = inject(ProfileService);
  private readonly toasts = inject(ToastStore);
  private readonly gameSettings = inject(GameSettingsApiService);

  protected readonly shown = linkedSignal(() => this.stats());
  protected readonly picked = linkedSignal(() => this.shown().season);
  protected readonly loading = signal(false);
  private readonly seasons = resource({
    params: () => this.mode(),
    loader: ({ params }) => this.gameSettings.seasons(params),
  });
  protected readonly seasonOptions = computed(() => {
    const seasons = loaded(this.seasons) ?? [];
    return seasons.length > 1 ? seasons.map(({ id, name }) => ({ id, label: name })) : null;
  });

  protected readonly name = computed(() => CHAPTER_NAMES[this.mode()]);
  protected readonly better = computed(() =>
    SOLO_RANKING[this.mode()] === 'lowest' ? 'lower' : 'higher',
  );
  protected readonly format = computed(() => {
    const mode = this.mode();
    return (result: number): string => formatResult(mode, result);
  });
  protected readonly scale = computed(() =>
    this.mode() === 'highscore'
      ? (points: number): string => COMPACT.format(points).toLowerCase()
      : formatClock,
  );
  protected readonly caption = computed(() => (this.shown().best ? 'Personal best over time' : ''));
  protected readonly until = computed(
    () => loaded(this.seasons)?.find(({ id }) => id === this.shown().season)?.until ?? null,
  );
  protected readonly bestRows = computed((): StatRow[] => {
    const stats = this.shown().best?.stats;
    if (!stats) return [];
    const perfectClears = { label: 'Perfect clears', value: stats.perfectClears };
    const level = { label: 'Level', value: stats.level };
    return [
      { label: 'BPS', value: stats.shotsPerSecond.toFixed(2) },
      { label: 'Best combo', value: stats.maxCombo },
      { label: 'Shots', value: formatPoints(stats.shots) },
      { label: 'Cleared', value: formatPoints(countCleared(stats)) },
      { label: 'Largest clear', value: stats.largestClear },
      this.mode() === 'sprint' ? perfectClears : level,
    ];
  });
  protected readonly rows = computed((): StatRow[] => {
    const { totals, average } = this.shown();
    return [
      { label: 'BPS', value: averageBps(paceOf(totals)) },
      { label: 'Best combo', value: totals.maxCombo },
      { label: 'Average', value: average === null ? '–' : this.format()(average) },
      { label: 'Runs', value: formatPoints(totals.games) },
      { label: 'Time played', value: formatPlaytime(totals.playtimeMs) },
      { label: 'Wall bounces', value: formatPoints(totals.wallBounces) },
      { label: 'Largest clear', value: totals.largestClear },
      { label: 'Perfect clears', value: formatPoints(totals.perfectClears) },
    ];
  });

  protected readonly styles = {
    best: css({ display: 'flex', flexDir: 'column', stageGap: 14 }),
    result: css({ textStyle: 'galaxy.card', fontVariantNumeric: 'tabular-nums' }),
    when: css({
      display: 'flex',
      alignItems: 'center',
      gap: '12',
      textStyle: 'galaxy.row',
      fontWeight: 'bold',
      color: 'fg.muted',
      '--quiet': '{colors.fg.default}',
      '--watch': 'max(28px, calc(var(--stage) * 30))',
      '--run': '{sizes.pill}',
    }),
    none: css({ textStyle: 'galaxy.row', fontWeight: 'bold', color: 'fg.muted' }),
    games: css({ gridColumn: '1 / -1', minW: '0' }),
  };

  constructor() {
    toastLoadErrors(this.seasons, 'The seasons');
  }

  protected date(achievedAt: string): string {
    return new Date(achievedAt).toLocaleDateString('en', { dateStyle: 'medium' });
  }

  protected async pick(season: number): Promise<void> {
    this.picked.set(season);
    const changed = await this.toasts.attempt(
      flag(this.loading),
      async () => {
        const stats = await this.profiles.seasonStats(this.username(), this.mode(), season);
        if (this.picked() === season) this.shown.set(stats);
      },
      "The season didn't load",
    );
    if (!changed && this.picked() === season) this.picked.set(this.shown().season);
  }
}
