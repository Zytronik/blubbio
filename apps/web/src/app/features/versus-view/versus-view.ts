import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  output,
  signal,
  untracked,
  viewChildren,
} from '@angular/core';
import {
  type GameState,
  type PlayStats,
  boardReplays,
  bubblesLeft,
  combineStats,
  summarizeReplay,
  timeLeft,
} from '@blubbio/game';
import {
  type LobbyMode,
  type MatchEnd,
  isGuestName,
  lobbyGameMode,
  replayFile,
  replayRecord,
  seriesWinner,
  ROUND_PAUSE_MS,
} from '@blubbio/shared';
import type { BoardRenderer } from '@blubbio/visuals';
import { css } from 'styled-system/css';
import { table as tableRecipe } from 'styled-system/recipes';
import { GameLoading } from '../../ui/game-loading/game-loading';
import { MountedBoards } from '../../core/game/mounted-boards';
import { FormButton } from '../../ui/form-button/form-button';
import { PlayerName } from '../player-name/player-name';
import { type Tab, Tabs } from '../../ui/tabs/tabs';
import { AudioService } from '../../core/audio/audio.service';
import { ActiveGameService } from '../../core/game/active-game.service';
import { endBanner } from '../../core/game/end-banner';
import { formatGameTime } from '../../core/game/format-time';
import { formatPoints } from '../../core/game/format-result';
import { boardBanners, drawBoards } from '../../core/game/boards';
import { countdownSound } from '../../core/game/game-sounds';
import { type ActionEvent, readKeyboard } from '../../core/game/keyboard';
import { type MatchScore, scoreLine } from '../../core/rooms/series-score';
import { GameLoader } from '../../core/game/game-loader';
import { statRows } from '../../core/game/stat-rows';
import { replayDownload } from '../../core/replays/replay-download';
import { ClockService } from '../../core/rooms/clock.service';
import type { MatchPlayback } from '../../core/rooms/match-playback';
import type { FinishedRound } from '../../core/rooms/match.service';
import { MatchSession } from '../../core/rooms/match-session';
import { SettingsStore } from '../../core/settings/settings.store';
import { repeat, ticker } from '../../core/time/timers';

const TABLE = tableRecipe();

const COUNTDOWN_STEP_MS = 1000;
const GO_MS = 500;
const PING_EVERY_MS = 2000;
const COUNTDOWN_TICK_MS = 250;

const MATCH_TAB = 'match';

function headline(
  { reason }: MatchEnd,
  winner: number | null,
  seat: number | null,
  names: string[],
  rounds: boolean,
): string {
  const what = rounds ? ' the match' : '';
  if (reason === 'host') return rounds ? 'Match ended' : 'Game ended';
  if (winner !== null && seat === null) return `${names[winner] ?? 'Player'} wins${what}!`;
  if (winner === seat) return `You win${what}!`;
  return winner === null ? 'Draw' : `You lose${what}`;
}

type Finish = 'target' | 'time' | null;

function finishOf(boards: GameState[]): Finish {
  const won = boards.find((board) => board.status === 'won');
  if (!won) return null;
  return won.settings.clearTarget === null ? 'time' : 'target';
}

function explanation({ winner, reason }: MatchEnd, seat: number | null, finish: Finish): string {
  if (reason === 'host') return 'The host ended the game.';
  if (reason === 'left') return seat === null ? 'The other player left.' : 'Your opponent left.';
  if (finish === 'target') {
    return winner === null ? 'Both reached the target at the same moment.' : 'First to the target.';
  }
  if (finish === 'time') {
    return winner === null ? 'Time ran out on a tie.' : 'The most points when time ran out.';
  }
  return winner === null ? 'Both topped out at the same moment.' : 'Knockout.';
}

interface Progress {
  count: string;
  unit: string;
}

function progressOf(board: GameState | undefined): Progress | null {
  if (!board) return null;
  const left = bubblesLeft(board);
  if (left !== null) return { count: String(left), unit: 'left' };
  return board.settings.score ? { count: formatPoints(board.stats.score), unit: 'points' } : null;
}

function sameProgress(a: readonly (Progress | null)[], b: readonly (Progress | null)[]): boolean {
  return a.length === b.length && a.every((line, i) => line?.count === b[i]?.count);
}

function roundHeadline(
  { winner }: MatchEnd,
  round: number,
  seat: number | null,
  names: string[],
): string {
  if (winner === null) return `Round ${round} is a draw`;
  return `Round ${round} to ${winner === seat ? 'you' : (names[winner] ?? 'Player')}`;
}

function seatsOf(session: MatchPlayback): number[] {
  const seats = session.start.playerIds.map((_, seat) => seat);
  const own = session.seat;
  return own === null ? seats : [own, ...seats.filter((seat) => seat !== own)];
}

@Component({
  selector: 'app-versus-view',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormButton, GameLoading, PlayerName, Tabs],
  template: `
    <main [class]="styles.root">
      <header [class]="styles.hud">
        <span [class]="scored() ? styles.scoreTime : styles.time">{{ time() }}</span>
        @if (!watching()) {
          <dl [class]="styles.readout" aria-label="Connection">
            <dt>Ping</dt>
            <dd [class]="styles.value">{{ ping() }}</dd>
            <dt>Grace</dt>
            <dd [class]="styles.value">{{ graces() }}</dd>
            <dt>Moved</dt>
            <dd [class]="styles.value">{{ moved() }}</dd>
            <dt>Deepest rewind</dt>
            <dd [class]="styles.value">{{ rewind() }} ms</dd>
            <dt>Resyncs</dt>
            <dd [class]="styles.value">{{ resyncs() }}</dd>
          </dl>
        }
        <div [class]="styles.actions">
          @if (watching()) {
            <button
              type="button"
              appButton
              tone="ghost"
              size="sm"
              sound="back"
              (click)="left.emit()"
            >
              Stop watching
            </button>
          } @else {
            @if (canEnd() && result() === null) {
              <button type="button" appButton tone="secondary" size="sm" (click)="ended.emit()">
                End game
              </button>
            }
            <button type="button" appButton tone="ghost" size="sm" sound="back" (click)="leave()">
              Leave room
            </button>
          }
        </div>
      </header>

      <div [class]="styles.boards">
        @if (loading() !== 'done') {
          <app-game-loading [failed]="loading() === 'failed'" />
        }
        @for (seat of seats(); track $index) {
          <section [class]="styles.board" [attr.aria-label]="nameOf(seat) + '\\'s board'">
            @if (progress()[$index]; as line) {
              <p [class]="styles.progress">
                <span [class]="scored() ? styles.scoreCount : undefined">{{ line.count }}</span>
                {{ line.unit }}
              </p>
            }
            <div #stage [class]="styles.stage">
              @if (banners()[$index]; as text) {
                <p [class]="styles.banner" role="status">{{ text }}</p>
              }
            </div>
            <h2 [class]="styles.name">
              <app-player-name
                [username]="nameOf(seat)"
                [plain]="seat === session().seat"
                [align]="$first ? 'start' : 'end'"
                [cardAbove]="true"
              />
            </h2>
          </section>
        }

        @if (between(); as round) {
          <div [class]="styles.backdrop">
            <section [class]="styles.results" aria-labelledby="round-result">
              <h2 id="round-result" [class]="styles.headline">{{ round.headline }}</h2>
              <p [class]="styles.bigScore">{{ round.score }}</p>
              <p [class]="styles.muted" role="status">
                First to {{ round.firstTo }} · the next round starts
                {{ nextRoundIn() > 0 ? 'in ' + nextRoundIn() + ' s' : 'now' }}.
              </p>
            </section>
          </div>
        } @else if (result(); as shown) {
          <div [class]="styles.backdrop">
            <section [class]="styles.results" aria-labelledby="match-result">
              <h2 id="match-result" [class]="styles.headline">{{ shown.headline }}</h2>
              <p>{{ shown.explanation }}</p>
              @if (scoreLine(); as line) {
                <p [class]="styles.score">{{ line }}</p>
              }
              @if (shown.tabs.length > 2) {
                <app-tabs label="Results of" [tabs]="shown.tabs" [(selected)]="shownTab" />
              }
              <table [class]="styles.table">
                <thead>
                  <tr>
                    <td></td>
                    @for (seat of seats(); track $index) {
                      <th scope="col" [class]="styles.cell">{{ nameOf(seat) }}</th>
                    }
                  </tr>
                </thead>
                <tbody>
                  @for (row of shown.rows; track row.label) {
                    <tr>
                      <th scope="row" [class]="styles.label">{{ row.label }}</th>
                      @for (value of row.values; track $index) {
                        <td [class]="styles.cell">{{ value }}</td>
                      }
                    </tr>
                  }
                </tbody>
              </table>
              <div [class]="styles.actions">
                <button type="button" appButton sound="back" (click)="closed.emit()">
                  {{ watching() ? 'Back' : 'Back to the room' }}
                </button>
                <button type="button" appButton tone="ghost" (click)="download()">
                  Download replay
                </button>
              </div>
            </section>
          </div>
        }
      </div>
    </main>
  `,
})
export class VersusView {
  readonly session = input.required<MatchPlayback>();
  readonly end = input<MatchEnd | null>(null);
  readonly usernames = input<string[]>([]);
  readonly canEnd = input(false);
  readonly score = input<MatchScore | null>(null);
  readonly mode = input<LobbyMode>('standard');
  readonly rounds = input<FinishedRound[]>([]);
  readonly left = output();
  readonly ended = output();
  readonly closed = output();

  private readonly clock = inject(ClockService);
  private readonly downloadFile = replayDownload();
  private readonly audio = inject(AudioService);
  private readonly loader = inject(GameLoader);
  private readonly activeGame = inject(ActiveGameService);
  private readonly settingsStore = inject(SettingsStore);
  private readonly stages = viewChildren<ElementRef<HTMLElement>>('stage');

  protected readonly seats = computed(() => seatsOf(this.session()));
  protected readonly scored = computed(() => this.mode() === 'highscore');
  protected readonly watching = computed(() => this.session().seat === null);
  protected readonly ping = computed(() => {
    const ping = this.clock.ping();
    return ping === null ? '–' : `${ping} ms`;
  });
  protected readonly time = signal(formatGameTime(0));
  protected readonly graces = signal('');
  protected readonly moved = signal(0);
  protected readonly rewind = signal(0);
  protected readonly resyncs = signal(0);
  private readonly boards = new MountedBoards<BoardRenderer>();
  protected readonly loading = signal<'loading' | 'failed' | 'done'>('loading');
  protected readonly banners = boardBanners();
  protected readonly progress = linkedSignal<(Progress | null)[]>(
    () => this.seats().map((seat) => progressOf(this.session().state.boards[seat])),
    { equal: sameProgress },
  );

  protected readonly scoreLine = computed(() => {
    const score = this.score();
    return score && `${this.scoreOf(score)} · first to ${score.firstTo}`;
  });
  private readonly played = computed(() => {
    const end = this.end();
    if (!end) return [];
    const rounds = this.rounds();
    const shown = rounds.length > 0 ? rounds : [{ start: this.session().start, end }];
    return shown.map((round) => {
      const replay = replayRecord(round.start, round.end.record);
      const boards = boardReplays(replay);
      return { end: round.end, boards, summaries: boards.map(summarizeReplay) };
    });
  });
  protected readonly between = computed(() => {
    const score = this.score();
    const end = this.end();
    if (!score || score.over || !end) return null;
    const { seat } = this.session();
    return {
      headline: roundHeadline(end, this.played().length, seat, this.usernames()),
      score: this.scoreOf(score),
      firstTo: score.firstTo,
    };
  });
  private readonly over = computed(() => this.end() !== null && this.between() === null);
  private readonly endedAt = computed(() => (this.end() ? performance.now() : null));
  private readonly now = ticker(COUNTDOWN_TICK_MS);
  protected readonly nextRoundIn = computed(() => {
    const endedAt = this.endedAt();
    if (endedAt === null) return 0;
    return Math.max(0, Math.ceil((endedAt + ROUND_PAUSE_MS - this.now()) / 1000));
  });
  protected readonly shownTab = linkedSignal(() => {
    this.end();
    return MATCH_TAB;
  });
  protected readonly result = computed(() => {
    const end = this.end();
    if (!end) return null;
    const { seat } = this.session();
    const score = this.score();
    const played = this.played();
    const winner = score ? seriesWinner(score.wins, score.firstTo) : end.winner;
    const tabs: Tab[] = [
      { id: MATCH_TAB, label: 'Match' },
      ...played.map((_, i) => ({ id: `round-${i + 1}`, label: `Round ${i + 1}` })),
    ];
    const tab = this.shownTab();
    const round = played[tabs.findIndex(({ id }) => id === tab) - 1];
    const duration = played.reduce((total, { boards }) => total + (boards[0]?.duration ?? 0), 0);
    const statsOf = (shownSeat: number): PlayStats | undefined =>
      round
        ? round.summaries[shownSeat]?.stats
        : combineStats(
            played.flatMap(({ summaries }) => summaries[shownSeat]?.stats ?? []),
            duration,
          );
    const columns = this.seats().map((shownSeat) => {
      const stats = statsOf(shownSeat);
      return stats ? statRows(stats, lobbyGameMode(this.mode())) : [];
    });
    return {
      headline: headline(
        end,
        end.reason === 'left' ? end.winner : winner,
        seat,
        this.usernames(),
        score !== null,
      ),
      explanation: explanation(end, seat, finishOf(this.session().state.boards)),
      tabs,
      rows: (columns[0] ?? []).map(({ label }, i) => ({
        label,
        values: columns.map((column) => column[i]?.value ?? ''),
      })),
    };
  });

  protected readonly styles = {
    root: css({
      display: 'grid',
      gridTemplateColumns: 'minmax(0, 1fr)',
      gridTemplateRows: 'auto 1fr',
      gap: 'section',
      h: 'screen',
      px: 'section',
      paddingBlockEnd: 'section',
      paddingBlockStart: '64',
    }),
    hud: css({
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 'section',
    }),
    time: css({
      textStyle: 'heading.screen',
      color: 'mode.rooms',
      fontVariantNumeric: 'tabular-nums',
    }),
    scoreTime: css({
      textStyle: 'heading.score',
      color: 'mode.rooms',
      fontVariantNumeric: 'tabular-nums',
    }),
    readout: css({
      display: 'grid',
      gridAutoFlow: 'column',
      gridTemplateRows: 'auto auto',
      columnGap: 'stack',
      textStyle: 'body.small',
      layerStyle: 'muted',
    }),
    value: css({ fontVariantNumeric: 'tabular-nums' }),
    actions: css({ display: 'flex', gap: 'field' }),
    boards: css({
      pos: 'relative',
      display: 'grid',
      gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
      gap: 'section',
      minH: '0',
    }),
    board: css({ display: 'flex', flexDir: 'column', gap: 'field', minH: '0' }),
    name: css({ display: 'flex', justifyContent: 'center', textStyle: 'body.label' }),
    progress: css({
      textStyle: 'body.label',
      textAlign: 'center',
      fontVariantNumeric: 'tabular-nums',
    }),
    scoreCount: css({ textStyle: 'heading.score' }),
    muted: css({ layerStyle: 'muted' }),
    stage: css({ pos: 'relative', flex: '1', minH: '0', overflow: 'hidden' }),
    banner: css({
      pos: 'absolute',
      inset: '0',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      textStyle: 'heading.hero',
      color: 'mode.rooms',
      pointerEvents: 'none',
    }),
    backdrop: css({
      pos: 'absolute',
      inset: '0',
      zIndex: 'raised',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      layerStyle: 'backdrop',
    }),
    results: css({
      display: 'flex',
      flexDir: 'column',
      gap: 'stack',
      p: 'section',
      bg: 'bg.raised',
      rounded: 'md',
    }),
    headline: css({ textStyle: 'heading.screen', color: 'mode.rooms' }),
    score: css({ textStyle: 'body.label' }),
    bigScore: css({ textStyle: 'heading.hero', fontVariantNumeric: 'tabular-nums' }),
    table: TABLE.root,
    label: TABLE.head,
    cell: TABLE.number,
  };

  constructor() {
    const { audio, activeGame } = this;
    effect(() => {
      const playing = !this.watching() && !this.over();
      untracked(() => (playing ? activeGame.start('versus') : activeGame.stop()));
    });
    effect(() => {
      const end = this.end();
      if (!end) {
        audio.playMusic('game');
        return;
      }
      audio.stopMusic();
      const { seat } = untracked(this.session);
      if (seat !== null && end.winner === seat) audio.play('win');
    });

    inject(DestroyRef).onDestroy(() => {
      activeGame.stop();
      audio.playMusic('menu');
    });

    afterNextRender(() => {
      this.boards
        .mount(
          () => Promise.all(this.stages().map((stage) => this.loader.board(stage.nativeElement))),
          (renderers) => {
            this.loading.set('done');
            return this.run(renderers);
          },
        )
        .catch(() => this.loading.set('failed'));
    });
  }

  protected async leave(): Promise<void> {
    if (await this.activeGame.confirmLeave()) this.left.emit();
  }

  protected download(): void {
    const played = this.played();
    if (played.length === 0) return;
    const players = this.session().start.playerIds.map((_, seat) => {
      const username = this.nameOf(seat);
      return { username, registered: !isGuestName(username) };
    });
    const rounds = played.map(({ boards, end }) => ({ boards, winner: end.winner }));
    const file = replayFile('versus', new Date().toISOString(), players, rounds);
    this.downloadFile(file);
  }

  private scoreOf(score: MatchScore): string {
    return scoreLine(this.seats().map((seat) => score.wins[seat] ?? 0));
  }

  protected nameOf(seat: number): string {
    return this.usernames()[seat] ?? 'Player';
  }

  private run(renderers: readonly BoardRenderer[]): () => void {
    const onAction = (event: ActionEvent): void => {
      if (event.action === 'back' && event.pressed) {
        if (this.over()) this.closed.emit();
        else void this.leave();
        return;
      }
      const session = this.session();
      if (!this.clock.synced() || !(session instanceof MatchSession)) return;
      session.act(event, session.gameTime(this.clock.serverTime(event.time)));
    };
    const stopKeyboard = readKeyboard(this.settingsStore.settings().controls, onAction);
    void this.clock.measure();
    const stopPinging = repeat(PING_EVERY_MS, () => void this.clock.measure());

    const stopFrames = drawBoards(this.audio, renderers, (now) => {
      if (!this.clock.synced()) return null;
      const session = this.session();
      const t = session.gameTime(this.clock.serverTime(now));
      const events = session.update(t);
      const seats = this.seats();
      const boards = seats.map((seat) => session.state.boards[seat]);
      this.show(session, t, seats);
      return {
        boards,
        times: boards.map((board) => board?.endedAt ?? board?.t ?? 0),
        events: seats.map((seat) => events[seat]),
        muted: false,
      };
    });

    return () => {
      stopFrames();
      stopPinging();
      stopKeyboard();
    };
  }

  private show(session: MatchPlayback, t: number, seats: number[]): void {
    const { state } = session;
    const first = state.boards[seats[0] ?? 0];
    this.time.set(formatGameTime((first && timeLeft(first, state.t)) ?? state.t));
    this.progress.set(seats.map((seat) => progressOf(state.boards[seat])));
    if (session instanceof MatchSession) {
      const { numbers } = session;
      this.graces.set(seats.map((seat) => numbers.graces[seat] ?? 0).join(' / ') + ' ms');
      this.moved.set(numbers.moved);
      this.rewind.set(numbers.deepestRewind);
      this.resyncs.set(numbers.resyncs);
    }
    const counted = session.seat;
    const banners = seats.map((seat) => {
      const board = state.boards[seat];
      const end = board ? endBanner(board.status, false) : null;
      if (end !== null) return end;
      if (counted !== null && seat !== counted) return null;
      if (t < 0) return String(Math.ceil(-t / COUNTDOWN_STEP_MS));
      return t < GO_MS ? 'Go!' : null;
    });
    const sound = banners[0] === this.banners()[0] ? null : countdownSound(banners[0] ?? null);
    if (sound !== null) this.audio.play(sound);
    this.banners.set(banners);
  }
}
