import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  input,
  output,
} from '@angular/core';
import {
  type GameEvent,
  type GameSummary,
  type PlayerInput,
  type Replay,
  summarizeReplay,
} from '@blubbio/game';
import { SOLO_SETTINGS, type SoloMode } from '@blubbio/shared';
import {
  type GameDriver,
  type GameFrame,
  GameStage,
} from '../../../components/game-stage/game-stage';
import { AudioService } from '../../../core/audio/audio.service';
import { type ActionEvent, readKeyboard } from '../../../core/game/keyboard';
import { SocketService } from '../../../core/rooms/socket.service';
import { SettingsStore } from '../../../core/settings/settings.store';
import { GameSession } from './game-session';

export interface GameResult {
  replay: Replay<PlayerInput>;
  summary: GameSummary;
}

const COUNTDOWN_STEP_MS = 300;
const COUNTDOWN_STEPS = ['3', '2', '1'];
const COUNTDOWN_MS = COUNTDOWN_STEPS.length * COUNTDOWN_STEP_MS;
const END_PAUSE_MS = 1500;
// How often admins watching get the new inputs
const REPORT_MS = 250;

@Component({
  selector: 'app-game-view',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [GameStage],
  template: `<app-game-stage [driver]="driver" />`,
})
export class GameView {
  readonly mode = input.required<SoloMode>();
  readonly finished = output<GameResult>();
  readonly left = output();

  private readonly settingsStore = inject(SettingsStore);
  private readonly audio = inject(AudioService);
  private readonly socket = inject(SocketService).socket;

  private session: GameSession | null = null;
  private pending: GameEvent[] = [];
  private reported = false;
  private endTimer: ReturnType<typeof setTimeout> | undefined;
  // What watchers already have
  private sentInputs = 0;
  private sentTime = -1;

  protected readonly driver: GameDriver = { frame: (now) => this.frame(now) };

  constructor() {
    const stopKeyboard = readKeyboard(this.settingsStore.settings().controls, (event) =>
      this.onAction(event),
    );
    const reporting = setInterval(() => this.report(), REPORT_MS);
    inject(DestroyRef).onDestroy(() => {
      stopKeyboard();
      clearInterval(reporting);
      clearTimeout(this.endTimer);
      if (this.session) {
        this.report();
        this.socket.emit('solo:end');
      }
    });
  }

  private onAction(event: ActionEvent): void {
    const { session } = this;
    if (event.pressed && event.action === 'back') {
      this.left.emit();
    } else if (!session) {
      return;
    } else if (event.pressed && event.action === 'restart') {
      clearTimeout(this.endTimer);
      this.reported = false;
      session.restart(performance.now());
      this.audio.playMusic('game');
      this.announce(session);
    } else {
      this.pending.push(...session.act(event));
    }
  }

  private frame(now: number): GameFrame {
    const session = this.session ?? this.begin(now);
    const events = [...this.pending, ...session.update(now)];
    this.pending = [];
    const { state } = session;
    const t = state.endedAt ?? Math.max(state.t, session.gameTime(now));
    if (state.status !== 'playing' && !this.reported) {
      this.reported = true;
      const replay = session.replay();
      const summary = summarizeReplay(replay);
      this.endTimer = setTimeout(() => this.finished.emit({ replay, summary }), END_PAUSE_MS);
    }
    return { state, t, events, banner: this.banner(session, now, t) };
  }

  // On the first frame, so the countdown starts once the board shows.
  private begin(now: number): GameSession {
    const { handling } = this.settingsStore.settings();
    const session = new GameSession(SOLO_SETTINGS[this.mode()], handling, COUNTDOWN_MS, now);
    this.session = session;
    this.announce(session);
    return session;
  }

  private announce(session: GameSession): void {
    const { seed, handling } = session.replay();
    this.socket.emit('solo:start', { mode: this.mode(), seed, handling });
    this.sentInputs = 0;
    this.sentTime = -1;
  }

  // Inputs only ever get times from the game's latest time on, so everything up to it is here.
  private report(): void {
    const { session } = this;
    if (!session) return;
    const inputs = session.inputsFrom(this.sentInputs);
    const { t } = session.state;
    if (inputs.length === 0 && t === this.sentTime) return;
    this.socket.emit('solo:progress', { t, inputs });
    this.sentInputs += inputs.length;
    this.sentTime = t;
  }

  private banner(session: GameSession, now: number, t: number): string | null {
    const { status } = session.state;
    if (status === 'won') return 'Finished!';
    if (status === 'lost') return 'Topped out';
    const countdownLeft = session.countdownLeft(now);
    if (countdownLeft > 0) {
      const step = Math.floor((COUNTDOWN_MS - countdownLeft) / COUNTDOWN_STEP_MS);
      return COUNTDOWN_STEPS[step] ?? null;
    }
    return t < COUNTDOWN_STEP_MS ? 'Go!' : null;
  }
}
