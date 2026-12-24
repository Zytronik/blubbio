import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  input,
  output,
} from '@angular/core';
import {
  type GameEvent,
  NO_OPTIONS,
  type SoloOptions,
  applyOptions,
  summarizeReplay,
} from '@blubbio/game';
import type { ModeSettings, SoloMode } from '@blubbio/shared';
import { AudioService } from '../../core/audio/audio.service';
import { ActiveGameService } from '../../core/game/active-game.service';
import type { GameResult } from '../../core/game/game-result';
import { type ActionEvent, readKeyboard } from '../../core/game/keyboard';
import { SOLO_COUNTDOWN_MS, soloBanner } from '../../core/game/solo-banner';
import { SocketService } from '../../core/rooms/socket.service';
import { SettingsStore } from '../../core/settings/settings.store';
import { type GameDriver, type GameFrame, GameStage } from '../game-stage/game-stage';
import { GameSession } from '../../core/game/game-session';
import { SoloEdits } from '../../core/game/solo-edits';
import { AuthStore } from '../../core/auth/auth.store';
import { DevtoolsLink, soloGame } from '../../core/devtools/devtools-link';
import { Delay, repeat } from '../../core/time/timers';

const END_PAUSE_MS = 1500;
const REPORT_MS = 250;

@Component({
  selector: 'app-game-view',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [GameStage],
  template: `<app-game-stage [mode]="mode()" [driver]="driver" [player]="player()" [own]="true" />`,
})
export class GameView {
  readonly mode = input.required<SoloMode>();
  readonly settings = input.required<ModeSettings>();
  readonly options = input<SoloOptions>(NO_OPTIONS);
  readonly finished = output<GameResult>();
  readonly left = output();

  private readonly auth = inject(AuthStore);
  protected readonly player = computed(() => this.auth.user()?.username ?? '');
  private readonly settingsStore = inject(SettingsStore);
  private readonly audio = inject(AudioService);
  private readonly socket = inject(SocketService).socket;
  private readonly activeGame = inject(ActiveGameService);

  private session: GameSession | null = null;
  private pending: GameEvent[] = [];
  private reported = false;
  private readonly endDelay = new Delay();
  private sentInputs = 0;
  private sentTime = -1;

  protected readonly driver: GameDriver = { frame: (now) => this.frame(now) };

  constructor() {
    const stopKeyboard = readKeyboard(this.settingsStore.settings().controls, (event) =>
      this.onAction(event),
    );
    const stopReporting = repeat(REPORT_MS, () => this.report());
    inject(DevtoolsLink).share(() => {
      const user = this.auth.user();
      return this.session && user ? soloGame(user.id, user.username, this.session.state) : null;
    });
    inject(SoloEdits).receive((edit) => {
      if (this.session) this.pending.push(...this.session.edit(edit, performance.now()));
    });
    inject(DestroyRef).onDestroy(() => {
      this.activeGame.stop();
      stopKeyboard();
      stopReporting();
      if (this.session) {
        this.report();
        this.socket.emit('solo:end');
      }
    });
  }

  private onAction(event: ActionEvent): void {
    const { session } = this;
    if (event.pressed && event.action === 'back') {
      void this.leave();
    } else if (!session) {
      return;
    } else if (event.pressed && event.action === 'restart') {
      this.endDelay.cancel();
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
      this.activeGame.stop();
      const replay = session.replay();
      const result: GameResult = {
        mode: this.mode(),
        replay,
        summary: summarizeReplay(replay),
        settingsId: this.settings().id,
        seasonId: this.settings().seasonId,
        options: this.options(),
      };
      this.endDelay.run(END_PAUSE_MS, () => this.finished.emit(result));
    }
    const banner = soloBanner(state.status, session.countdownLeft(now), t);
    return { state, t, events, banner };
  }

  private begin(now: number): GameSession {
    const { handling } = this.settingsStore.settings();
    const settings = applyOptions(this.settings().settings, this.options());
    const session = new GameSession(settings, handling, SOLO_COUNTDOWN_MS, now);
    this.session = session;
    this.announce(session);
    return session;
  }

  private async leave(): Promise<void> {
    if (await this.activeGame.confirmLeave()) this.left.emit();
  }

  private announce(session: GameSession): void {
    this.activeGame.start(this.mode());
    const { seed, handling } = session.replay();
    this.socket.emit('solo:start', {
      mode: this.mode(),
      settingsId: this.settings().id,
      ...this.options(),
      seed,
      handling,
    });
    this.sentInputs = 0;
    this.sentTime = -1;
  }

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
}
