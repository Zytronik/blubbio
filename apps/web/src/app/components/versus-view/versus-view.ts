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
import { type PlayStats, boardReplays, combineStats, summarizeMatch } from '@blubbio/game';
import {
  type MatchEnd,
  isGuestName,
  replayFile,
  replayRecord,
  seriesWinner,
} from '@blubbio/shared';
import { BoardRenderer } from '@blubbio/visuals';
import { css } from 'styled-system/css';
import { GameLoading } from '../game-loading/game-loading';
import { FormButton } from '../form-button/form-button';
import { PlayerName } from '../player-name/player-name';
import { type Tab, Tabs } from '../tabs/tabs';
import { AudioService } from '../../core/audio/audio.service';
import { MenuSound } from '../../core/audio/menu-sound';
import { ActiveGameService } from '../../core/game/active-game.service';
import { formatGameTime } from '../../core/game/format-time';
import { countdownSound, eventSounds } from '../../core/game/game-sounds';
import { type ActionEvent, readKeyboard } from '../../core/game/keyboard';
import { aimView } from '../../core/game/aim-view';
import { GameLoader } from '../../core/game/game-loader';
import { readPalette } from '../../core/game/palette';
import { statRows } from '../../core/game/stat-rows';
import { downloadReplay } from '../../core/replays/replay-bytes';
import { ClockService } from '../../core/rooms/clock.service';
import type { MatchPlayback } from '../../core/rooms/match-playback';
import type { FinishedRound } from '../../core/rooms/match.service';
import { MatchSession } from '../../core/rooms/match-session';
import { SettingsStore } from '../../core/settings/settings.store';

const COUNTDOWN_STEP_MS = 1000;
const GO_MS = 500;
const PING_EVERY_MS = 2000;

const MATCH_TAB = 'match';

// Watching, the winner is named instead of "you". `winner` is the match's when it had rounds.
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

function explanation({ winner, reason }: MatchEnd, seat: number | null): string {
  if (reason === 'host') return 'The host ended the game.';
  if (reason === 'left') return seat === null ? 'The other player left.' : 'Your opponent left.';
  return winner === null ? 'Both topped out at the same moment.' : 'Knockout.';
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

export interface MatchScore {
  wins: number[];
  firstTo: number;
  // The last round: no next one follows.
  over: boolean;
}

function sameItems<T>(a: readonly T[], b: readonly T[]): boolean {
  return a.length === b.length && a.every((item, i) => item === b[i]);
}

// Your board first, then your opponent's; watching, by seat
function seatsOf(session: MatchPlayback): number[] {
  const seats = session.start.playerIds.map((_, seat) => seat);
  const own = session.seat;
  return own === null ? seats : [own, ...seats.filter((seat) => seat !== own)];
}

@Component({
  selector: 'app-versus-view',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormButton, GameLoading, MenuSound, PlayerName, Tabs],
  template: `
    <main [class]="styles.root">
      <header [class]="styles.hud">
        <span [class]="styles.time">{{ time() }}</span>
        <!-- For tuning the input grace in playtests -->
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
              appMenuSound="back"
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
            <button
              type="button"
              appButton
              tone="ghost"
              size="sm"
              appMenuSound="back"
              (click)="leave()"
            >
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
            <h2 [class]="styles.name">
              <app-player-name [username]="nameOf(seat)" />
              @if ($first && !watching()) {
                <span [class]="styles.muted">(you)</span>
              }
            </h2>
            <div #stage [class]="styles.stage">
              @if (banners()[$index]; as text) {
                <p [class]="styles.banner" role="status">{{ text }}</p>
              }
            </div>
          </section>
        }

        @if (between(); as round) {
          <div [class]="styles.backdrop">
            <section [class]="styles.results" aria-labelledby="round-result">
              <h2 id="round-result" [class]="styles.headline">{{ round.headline }}</h2>
              <p [class]="styles.bigScore">{{ round.score }}</p>
              <p [class]="styles.muted" role="status">
                First to {{ round.firstTo }} · the next round starts in a moment.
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
                <button type="button" appButton appMenuSound="back" (click)="closed.emit()">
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
  // Changes with every input: read each frame, not as a signal.
  readonly session = input.required<MatchPlayback>();
  readonly end = input<MatchEnd | null>(null);
  // By seat
  readonly usernames = input<string[]>([]);
  readonly canEnd = input(false);
  // Round wins by seat, when the match is one round of several
  readonly score = input<MatchScore | null>(null);
  // The match's rounds that have ended, this one included; without them, just this one
  readonly rounds = input<FinishedRound[]>([]);
  readonly left = output();
  readonly ended = output();
  readonly closed = output();

  private readonly clock = inject(ClockService);
  private readonly audio = inject(AudioService);
  private readonly loader = inject(GameLoader);
  private readonly activeGame = inject(ActiveGameService);
  private readonly settingsStore = inject(SettingsStore);
  private readonly stages = viewChildren<ElementRef<HTMLElement>>('stage');

  protected readonly seats = computed(() => seatsOf(this.session()));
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
  protected readonly loading = signal<'loading' | 'failed' | 'done'>('loading');
  protected readonly banners = signal<readonly (string | null)[]>([], { equal: sameItems });

  protected readonly scoreLine = computed(() => {
    const score = this.score();
    return score && `${this.scoreOf(score)} · first to ${score.firstTo}`;
  });
  // Each ended round, played again from its record
  private readonly played = computed(() => {
    const end = this.end();
    if (!end) return [];
    const rounds = this.rounds();
    const shown = rounds.length > 0 ? rounds : [{ start: this.session().start, end }];
    return shown.map((round) => {
      const replay = replayRecord(round.start, round.end.record);
      return { end: round.end, boards: boardReplays(replay), summaries: summarizeMatch(replay) };
    });
  });
  // The short card between two rounds of a match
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
      return stats ? statRows(stats, 'versus') : [];
    });
    return {
      headline: headline(
        end,
        end.reason === 'left' ? end.winner : winner,
        seat,
        this.usernames(),
        score !== null,
      ),
      explanation: explanation(end, seat),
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
      // Clear of the player badge in the top corner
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
    name: css({ display: 'flex', gap: 'field', textStyle: 'body.label' }),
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
    table: css({ textStyle: 'body.default' }),
    label: css({ textAlign: 'start', fontWeight: 'normal', layerStyle: 'muted', pe: 'stack' }),
    cell: css({ textAlign: 'end', fontVariantNumeric: 'tabular-nums', px: 'field' }),
  };

  constructor() {
    const { audio, activeGame } = this;
    // The view stays for every round of a match: each round starts the music again.
    effect(() => {
      const end = this.end();
      if (!end) {
        audio.playMusic('game');
        // Watching isn't playing: nothing to lose by leaving.
        if (!this.watching()) activeGame.start('versus');
        return;
      }
      activeGame.stop();
      audio.stopMusic();
      const { seat } = untracked(this.session);
      if (seat !== null && end.winner === seat) audio.play('win');
    });

    let destroyed = false;
    let stop: (() => void) | undefined;
    inject(DestroyRef).onDestroy(() => {
      destroyed = true;
      stop?.();
      activeGame.stop();
      audio.playMusic('menu');
    });

    // The room's Ready waits for the loader, so this is quick, well within the countdown.
    afterNextRender(async () => {
      const stages = this.stages().map((stage) => stage.nativeElement);
      const aim = aimView(this.settingsStore.settings().preview);
      try {
        await this.loader.load();
        const renderers = await Promise.all(
          stages.map((stage) => BoardRenderer.create(stage, readPalette(stage), aim)),
        );
        if (destroyed) {
          for (const renderer of renderers) renderer.destroy();
          return;
        }
        this.loading.set('done');
        stop = this.run(renderers);
      } catch {
        if (!destroyed) this.loading.set('failed');
      }
    });
  }

  protected async leave(): Promise<void> {
    if (await this.activeGame.confirmLeave()) this.left.emit();
  }

  // Every round of the match in one file
  protected download(): void {
    const played = this.played();
    if (played.length === 0) return;
    const players = this.session().start.playerIds.map((_, seat) => {
      const username = this.nameOf(seat);
      return { username, registered: !isGuestName(username) };
    });
    const rounds = played.map(({ boards, end }) => ({ boards, winner: end.winner }));
    const file = replayFile('versus', new Date().toISOString(), players, rounds);
    void downloadReplay(file);
  }

  // Your wins first; watching, by seat
  private scoreOf(score: MatchScore): string {
    return this.seats()
      .map((seat) => score.wins[seat] ?? 0)
      .join(' – ');
  }

  protected nameOf(seat: number): string {
    return this.usernames()[seat] ?? 'Player';
  }

  private run(renderers: BoardRenderer[]): () => void {
    const onAction = (event: ActionEvent): void => {
      if (event.action === 'back' && event.pressed) {
        if (this.end()) this.closed.emit();
        else void this.leave();
        return;
      }
      const session = this.session();
      if (!this.clock.synced() || !(session instanceof MatchSession)) return;
      session.act(event, session.gameTime(this.clock.serverTime(event.time)));
    };
    const stopKeyboard = readKeyboard(this.settingsStore.settings().controls, onAction);
    void this.clock.measure();
    const pinging = setInterval(() => void this.clock.measure(), PING_EVERY_MS);

    let frame = 0;
    let shown = this.session().state;
    const draw = (now: number): void => {
      const session = this.session();
      if (this.clock.synced()) {
        const t = session.gameTime(this.clock.serverTime(now));
        const events = session.update(t);
        const seats = this.seats();
        const { boards } = session.state;
        renderers.forEach((renderer, i) => {
          const seat = seats[i] ?? -1;
          const board = boards[seat];
          if (board) renderer.render(board, board.endedAt ?? board.t, now, events[seat] ?? []);
        });
        const own = session.seat;
        const before = own === null ? undefined : shown.boards[own];
        const after = own === null ? undefined : boards[own];
        if (own !== null && before && after) {
          for (const sound of eventSounds(events[own] ?? [], before, after)) {
            this.audio.play(sound);
          }
        }
        shown = session.state;
        this.show(session, t, seats);
      }
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(frame);
      clearInterval(pinging);
      stopKeyboard();
      for (const renderer of renderers) renderer.destroy();
    };
  }

  private show(session: MatchPlayback, t: number, seats: number[]): void {
    const { state } = session;
    this.time.set(formatGameTime(state.t));
    if (session instanceof MatchSession) {
      const { numbers } = session;
      this.graces.set(seats.map((seat) => numbers.graces[seat] ?? 0).join(' / ') + ' ms');
      this.moved.set(numbers.moved);
      this.rewind.set(numbers.deepestRewind);
      this.resyncs.set(numbers.resyncs);
    }
    // The countdown on your board; watching, on every board
    const counted = session.seat;
    const banners = seats.map((seat) => {
      if (state.boards[seat]?.status === 'lost') return 'KO';
      if (counted !== null && seat !== counted) return null;
      if (t < 0) return String(Math.ceil(-t / COUNTDOWN_STEP_MS));
      return t < GO_MS ? 'Go!' : null;
    });
    const sound = banners[0] === this.banners()[0] ? null : countdownSound(banners[0] ?? null);
    if (sound !== null) this.audio.play(sound);
    this.banners.set(banners);
  }
}
