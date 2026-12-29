import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  signal,
  untracked,
} from '@angular/core';
import {
  SOLO_FINISH,
  SOLO_MODES,
  type IsoTime,
  type ProfileGame,
  type SoloMode,
  isOneOf,
  paceOf,
  ratingsBefore,
  soloResult,
} from '@blubbio/shared';
import { css } from 'styled-system/css';
import { errorMessage } from '../../../../core/api/error-message';
import { timeAgo } from '../../../../core/dates/time-ago';
import { counted, formatResult } from '../../../../core/game/format-result';
import { formatClock } from '../../../../core/game/format-time';
import { whilePending } from '../../../../core/pending/pending';
import { averageApm } from '../../../../core/ranked/ranked-stats';
import { ReplaysApiService } from '../../../../core/replays/replays-api.service';
import { ToastStore } from '../../../../core/toasts/toast.store';
import { PlayerName } from '../../../../features/player-name/player-name';
import { FormButton } from '../../../../ui/form-button/form-button';
import { TryAgain } from '../../../../ui/try-again/try-again';
import { WatchLink } from '../../../../ui/watch-link/watch-link';
import { CHAPTER_NAMES } from '../mode-chapter/mode-chapter';

type GameHistory =
  | { mode: 'ranked'; rating: number; ratedAt: IsoTime | null }
  | { mode: SoloMode; season: number; bestAt: IsoTime };

const FIRST = 8;
const MORE = 8;

const row = css.raw({
  display: 'grid',
  alignItems: 'center',
  columnGap: '16',
  minH: '[max(52px, calc(var(--stage) * 66))]',
  py: '12',
  borderBlockStartWidth: 'thin',
  borderBlockStartStyle: 'solid',
  borderColor: 'sky.faint',
  textStyle: 'galaxy.row',
  fontVariantNumeric: 'tabular-nums',
  whiteSpace: 'nowrap',
});
const filled = css.raw(row, {
  rowGap: '4',
  gridTemplateColumns: {
    base: 'auto minmax(0, 1fr) auto 32px',
    _wide:
      'calc(var(--stage) * 130) calc(var(--stage) * 150) minmax(0, 1fr) repeat(4, calc(var(--stage) * 106)) calc(var(--stage) * 120) 32px',
  },
});
const quiet = css.raw({ color: 'fg.muted', fontWeight: 'bold' });
const result = css.raw({ textStyle: 'galaxy.action', fontSize: 'stageLead' });

function resultOf(game: ProfileGame): string {
  const { mode } = game;
  if (isOneOf(SOLO_MODES, mode)) {
    const finished = game.status === SOLO_FINISH[mode];
    return finished ? formatResult(mode, soloResult(mode, game, game)) : 'Topped out';
  }
  const ending = { won: 'Won', lost: 'Lost', ended: 'Ended' }[game.status];
  const rounds = game.score.reduce((total, won) => total + won, 0);
  return rounds > 1 || game.status === 'ended' ? `${ending} ${game.score.join('–')}` : ending;
}

function changeText({ ratingChange }: ProfileGame): string {
  if (ratingChange === null) return '';
  return `${ratingChange >= 0 ? '+' : '−'}${Math.abs(ratingChange)} Elo`;
}

function statsOf({ mode, stats, duration }: ProfileGame): string[] {
  const { shots, attack } = stats;
  const pace = `${stats.shotsPerSecond.toFixed(2)} bps`;
  const combo = `${stats.maxCombo} combo`;
  if (mode === 'versus') {
    const apm = averageApm(paceOf({ shots, attack, playtimeMs: duration }));
    return [pace, `${apm} apm`, combo, formatClock(duration)];
  }
  const reached = mode === 'sprint' ? counted(stats.wallBounces, 'bounce') : `level ${stats.level}`;
  return [pace, counted(shots, 'shot'), combo, reached];
}

@Component({
  selector: 'app-chapter-games',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormButton, PlayerName, TryAgain, WatchLink],
  host: { '[class]': 'styles.root' },
  template: `
    <h2 [class]="styles.title">{{ title() }}</h2>
    @if (games().length === 0) {
      @if (failed()) {
        <p role="alert" [class]="styles.message">
          The games didn't load.
          <app-try-again [pending]="loading()" (retry)="load()" />
        </p>
      } @else if (loading()) {
        <span [class]="styles.hidden" role="status" [attr.aria-label]="'Loading ' + label()"></span>
        <div aria-hidden="true" [class]="styles.list">
          @for (row of rowsToCome; track row) {
            <div [class]="styles.toCome"></div>
          }
        </div>
      } @else {
        <p [class]="styles.message">No games yet.</p>
      }
    } @else {
      <ul role="list" [attr.aria-label]="label()" [class]="styles.list">
        @for (game of shown(); track game.id) {
          <li [class]="styles.game">
            <span [class]="game.status === 'lost' && ranked() ? styles.lost : styles.result">
              {{ result(game) }}
            </span>
            @if (ranked()) {
              <span [class]="styles.rating">
                <span [class]="(game.ratingChange ?? 0) < 0 ? styles.fell : styles.rose">{{
                  changeText(game)
                }}</span>
                @if (ratings()[$index]; as rating) {
                  <span [class]="styles.quiet">{{ rating }}</span>
                }
              </span>
              <span [class]="styles.against">
                @for (opponent of game.opponents; track $index) {
                  <app-player-name [username]="opponent.username" [plain]="!opponent.registered" />
                }
              </span>
            } @else {
              <span [class]="styles.best">{{ game.playedAt === bestAt() ? 'Best' : '' }}</span>
            }
            <span [class]="styles.stats">
              @for (stat of statsOf(game); track $index) {
                <span [class]="styles.quiet">{{ stat }}</span>
              }
            </span>
            <time [attr.datetime]="game.playedAt" [title]="date(game)" [class]="styles.ago">
              {{ ago(game) }}
            </time>
            <app-watch-link
              [gameId]="game.hasReplay ? game.id : null"
              [class]="styles.watch"
              [what]="name() + ', ' + result(game) + ', ' + date(game)"
            />
          </li>
        }
      </ul>
      @if (hasMore() || games().length > count()) {
        <div [class]="styles.more">
          <button
            type="button"
            appButton
            tone="secondary"
            size="sm"
            [attr.aria-label]="'Show more ' + label()"
            [pending]="loading()"
            (click)="more()"
          >
            Show more
          </button>
        </div>
      }
    }
  `,
})
export class ChapterGames {
  readonly username = input.required<string>();
  readonly history = input.required<GameHistory>();

  private readonly api = inject(ReplaysApiService);
  private readonly toasts = inject(ToastStore);
  private readonly openedAt = Date.now();

  private readonly asked = computed(() => ({
    username: this.username(),
    history: this.history(),
  }));
  protected readonly ranked = computed(() => this.history().mode === 'ranked');
  protected readonly bestAt = computed(() => {
    const history = this.history();
    return history.mode === 'ranked' ? null : history.bestAt;
  });
  protected readonly name = computed(() => CHAPTER_NAMES[this.history().mode]);
  protected readonly title = computed(() => (this.ranked() ? 'Match history' : 'Run history'));
  protected readonly label = computed(() => `${this.name()} ${this.ranked() ? 'matches' : 'runs'}`);
  protected readonly rowsToCome = Array.from({ length: FIRST }, (_, index) => index);
  protected readonly count = linkedSignal({
    source: this.asked,
    computation: (): number => FIRST,
  });
  private readonly loaded = signal<ProfileGame[]>([]);
  protected readonly games = computed(() => {
    const history = this.history();
    if (history.mode !== 'ranked') return this.loaded();
    const { ratedAt } = history;
    return this.loaded().filter(({ playedAt }) => ratedAt !== null && playedAt <= ratedAt);
  });
  protected readonly shown = computed(() => this.games().slice(0, this.count()));
  protected readonly ratings = computed(() => {
    const history = this.history();
    if (history.mode !== 'ranked') return [];
    const changes = this.games().map(({ ratingChange }) => ratingChange ?? 0);
    return ratingsBefore(history.rating, changes.toReversed()).toReversed();
  });
  protected readonly hasMore = signal(false);
  protected readonly loading = signal(false);
  protected readonly failed = signal(false);
  protected readonly result = resultOf;
  protected readonly changeText = changeText;
  protected readonly statsOf = statsOf;

  protected readonly styles = {
    root: css({
      display: 'flex',
      flexDir: 'column',
      bg: 'bg.surface',
      rounded: 'mode',
      stagePt: 12,
      stagePb: 12,
      stagePs: { base: 20, _wide: 32 },
      stagePe: { base: 20, _wide: 32 },
      '--quiet': '{colors.fg.default}',
      '--watch': 'max(26px, min(32px, calc(var(--stage) * 30)))',
      '--run': '{sizes.pill}',
    }),
    message: css({ textStyle: 'galaxy.lead', color: 'fg.muted', py: '16' }),
    hidden: css({ srOnly: true }),
    title: css({
      display: 'flex',
      alignItems: 'center',
      minH: '[max(44px, calc(var(--stage) * 48))]',
      textStyle: 'galaxy.row',
    }),
    list: css({ display: 'grid' }),
    game: css(filled),
    toCome: css(row),
    result: css(result),
    lost: css(result, { color: 'fg.muted' }),
    best: css({ gridColumn: { base: '2', _wide: '2 / 4' }, color: '[var(--planet)]' }),
    rating: css({
      display: 'flex',
      alignItems: 'baseline',
      gap: '12',
      gridColumn: { base: '3 / -1', _wide: 'auto' },
      gridRow: { base: '2', _wide: 'auto' },
      justifySelf: { base: 'end', _wide: 'start' },
    }),
    rose: css(result, { color: 'status.success' }),
    fell: css(result, { color: 'status.error' }),
    against: css({
      gridColumn: { base: '1 / 3', _wide: 'auto' },
      gridRow: { base: '2', _wide: 'auto' },
      minW: '0',
      truncate: true,
    }),
    quiet: css(quiet),
    stats: css({
      display: { base: 'flex', _wide: 'contents' },
      justifyContent: 'space-between',
      maxW: '[calc(var(--stage) * 420)]',
      fontSize: { base: 'stageLabel', _wide: 'stageRow' },
      gridColumn: '1 / -1',
      gridRow: '3',
    }),
    ago: css(quiet, {
      gridColumn: { base: '3', _wide: '-3' },
      gridRow: { base: '1', _wide: 'auto' },
      textAlign: 'end',
    }),
    watch: css({
      gridColumn: { base: '4', _wide: '-2' },
      gridRow: { base: '1', _wide: 'auto' },
    }),
    more: css({
      display: 'flex',
      justifyContent: 'center',
      stagePt: 16,
      stagePb: 8,
      borderBlockStartWidth: 'thin',
      borderBlockStartStyle: 'solid',
      borderColor: 'sky.faint',
    }),
  };

  constructor() {
    effect(() => {
      this.asked();
      this.loaded.set([]);
      this.failed.set(false);
      void this.load();
    });
  }

  protected date({ playedAt }: ProfileGame): string {
    return new Date(playedAt).toLocaleString(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  }

  protected ago({ playedAt }: ProfileGame): string {
    return timeAgo(playedAt, this.openedAt);
  }

  protected async more(): Promise<void> {
    const next = this.count() + MORE;
    const asked = this.asked();
    if (this.hasMore() && this.games().length < next) await this.load();
    if (asked === this.asked()) this.count.set(Math.min(next, this.games().length));
  }

  protected async load(): Promise<void> {
    const asked = this.asked();
    const before = untracked(this.loaded).at(-1)?.playedAt ?? null;
    try {
      const page = await whilePending(
        (on) => {
          if (asked === this.asked()) this.loading.set(on);
        },
        () => this.api.profileGames(asked.username, asked.history, before),
      );
      if (asked !== this.asked()) return;
      this.loaded.update((games) => [...games, ...page.games]);
      this.hasMore.set(page.hasMore);
      this.failed.set(false);
    } catch (error: unknown) {
      if (asked !== this.asked()) return;
      if (before === null) this.failed.set(true);
      else this.toasts.error({ title: "The next games didn't load", text: errorMessage(error) });
    }
  }
}
