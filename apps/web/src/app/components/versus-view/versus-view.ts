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
  output,
  signal,
  untracked,
  viewChildren,
} from '@angular/core';
import { boardReplays, summarizeMatch } from '@blubbio/game';
import {
  type MatchEnd,
  isGuestName,
  replayFile,
  replayRecord,
  seriesWinner,
} from '@blubbio/shared';
import { BoardRenderer } from '@blubbio/visuals';
import { css } from 'styled-system/css';
import { FormButton } from '../form-button/form-button';
import { PlayerName } from '../player-name/player-name';
import { AudioService } from '../../core/audio/audio.service';
import { MenuSound } from '../../core/audio/menu-sound';
import { ActiveGameService } from '../../core/game/active-game.service';
import { formatGameTime } from '../../core/game/format-time';
import { countdownSound, eventSounds } from '../../core/game/game-sounds';
import { type ActionEvent, readKeyboard } from '../../core/game/keyboard';
import { readPalette } from '../../core/game/palette';
import { statRows } from '../../core/game/stat-rows';
import { downloadReplay } from '../../core/replays/replay-bytes';
import { ClockService } from '../../core/rooms/clock.service';
import type { MatchPlayback } from '../../core/rooms/match-playback';
import { MatchSession } from '../../core/rooms/match-session';
import { SettingsStore } from '../../core/settings/settings.store';

const COUNTDOWN_STEP_MS = 1000;
const GO_MS = 500;
const PING_EVERY_MS = 2000;

// Watching, the winner is named instead of "you".
function headline({ winner, reason }: MatchEnd, seat: number | null, names: string[]): string {
  if (winner !== null && seat === null) return `${names[winner] ?? 'Player'} wins!`;
  if (winner === seat) return 'You win!';
  if (winner !== null) return 'You lose';
  return reason === 'host' ? 'Game ended' : 'Draw';
}

function explanation({ winner, reason }: MatchEnd, seat: number | null): string {
  if (reason === 'host') return 'The host ended the game.';
  if (reason === 'left') return seat === null ? 'The other player left.' : 'Your opponent left.';
  return winner === null ? 'Both topped out at the same moment.' : 'Knockout.';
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
  imports: [FormButton, MenuSound, PlayerName],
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

        @if (result(); as shown) {
          <div [class]="styles.backdrop">
            <section [class]="styles.results" aria-labelledby="match-result">
              <h2 id="match-result" [class]="styles.headline">{{ shown.headline }}</h2>
              <p>{{ shown.explanation }}</p>
              @if (scoreLine(); as line) {
                <p [class]="styles.score">{{ line }}</p>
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
              @if (score()?.over === false) {
                <p [class]="styles.muted" role="status">The next round starts in a moment.</p>
              }
              <div [class]="styles.actions">
                @if (score()?.over !== false) {
                  <button type="button" appButton appMenuSound="back" (click)="closed.emit()">
                    {{ watching() ? 'Back' : 'Back to the room' }}
                  </button>
                }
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
  readonly left = output();
  readonly ended = output();
  readonly closed = output();

  private readonly clock = inject(ClockService);
  private readonly audio = inject(AudioService);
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
  protected readonly banners = signal<readonly (string | null)[]>([], { equal: sameItems });

  protected readonly scoreLine = computed(() => {
    const score = this.score();
    if (!score) return null;
    const wins = this.seats().map((seat) => score.wins[seat] ?? 0);
    const line = `${wins.join(' – ')} · first to ${score.firstTo}`;
    const leader = seriesWinner(score.wins, score.firstTo);
    return score.over && leader !== null ? `${line} · ${this.nameOf(leader)} wins the match` : line;
  });
  protected readonly result = computed(() => {
    const end = this.end();
    if (!end) return null;
    const session = this.session();
    const replay = replayRecord(session.start, end.record);
    const summaries = summarizeMatch(replay);
    const columns = this.seats().map((seat) => {
      const summary = summaries[seat];
      return summary ? statRows(summary.stats, { versus: true }) : [];
    });
    return {
      headline: headline(end, session.seat, this.usernames()),
      explanation: explanation(end, session.seat),
      rows: (columns[0] ?? []).map(({ label }, i) => ({
        label,
        values: columns.map((column) => column[i]?.value ?? ''),
      })),
      replay,
      playedAt: new Date().toISOString(),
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
    table: css({ textStyle: 'body.default' }),
    label: css({ textAlign: 'start', fontWeight: 'normal', layerStyle: 'muted', pe: 'stack' }),
    cell: css({ textAlign: 'end', fontVariantNumeric: 'tabular-nums', px: 'field' }),
  };

  constructor() {
    const { audio, activeGame } = this;
    audio.playMusic('game');
    effect(() => {
      const end = this.end();
      if (!end) {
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

    afterNextRender(async () => {
      const stages = this.stages().map((stage) => stage.nativeElement);
      const renderers = await Promise.all(
        stages.map((stage) => BoardRenderer.create(stage, readPalette(stage))),
      );
      if (destroyed) {
        for (const renderer of renderers) renderer.destroy();
        return;
      }
      stop = this.run(renderers);
    });
  }

  protected async leave(): Promise<void> {
    if (await this.activeGame.confirmLeave()) this.left.emit();
  }

  protected download(): void {
    const shown = this.result();
    if (!shown) return;
    const players = this.session().start.playerIds.map((_, seat) => {
      const username = this.nameOf(seat);
      return { username, registered: !isGuestName(username) };
    });
    const file = replayFile('versus', shown.playedAt, players, boardReplays(shown.replay));
    void downloadReplay(file, this.session().seat ?? 0);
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
