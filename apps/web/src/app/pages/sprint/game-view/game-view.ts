import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import {
  type GameEvent,
  type GameSettings,
  type GameSummary,
  type PlayerInput,
  type Replay,
  bubblesLeft,
  shotsPerSecond,
  summarizeReplay,
} from '@blubbio/game';
import { BoardRenderer } from '@blubbio/visuals';
import { css } from 'styled-system/css';
import { AudioService } from '../../../core/audio/audio.service';
import { ActiveGameService } from '../../../core/game/active-game.service';
import { SettingsStore } from '../../../core/settings/settings.store';
import { formatGameTime } from '../../../core/game/format-time';
import { GameSession } from './game-session';
import { type ActionEvent, readKeyboard } from '../../../core/game/keyboard';
import { countdownSound, eventSounds } from '../../../core/game/game-sounds';
import { readPalette } from '../../../core/game/palette';

export interface GameResult {
  replay: Replay<PlayerInput>;
  summary: GameSummary;
}

const COUNTDOWN_STEP_MS = 300;
const COUNTDOWN_STEPS = ['3', '2', '1'];
const COUNTDOWN_MS = COUNTDOWN_STEPS.length * COUNTDOWN_STEP_MS;
const END_PAUSE_MS = 1500;

@Component({
  selector: 'app-game-view',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main [class]="styles.root">
      <aside [class]="styles.hud" aria-label="Stats">
        <span [class]="styles.time">{{ time() }}</span>
        <dl [class]="styles.stats">
          @if (remaining() !== null) {
            <dt [class]="styles.label">Left</dt>
            <dd [class]="styles.value">{{ remaining() }}</dd>
          }
          <dt [class]="styles.label">Per second</dt>
          <dd [class]="styles.value">{{ perSecond() }}</dd>
        </dl>
      </aside>
      <div #stage [class]="styles.stage">
        @if (banner(); as text) {
          <p [class]="styles.banner" role="status">{{ text }}</p>
        }
      </div>
    </main>
  `,
})
export class GameView {
  readonly settings = input.required<GameSettings>();
  readonly finished = output<GameResult>();
  readonly left = output();

  private readonly settingsStore = inject(SettingsStore);
  private readonly stage = viewChild.required<ElementRef<HTMLElement>>('stage');

  protected readonly time = signal(formatGameTime(0));
  protected readonly remaining = signal<number | null>(null);
  protected readonly perSecond = signal('0.00');
  protected readonly banner = signal<string | null>(null);

  protected readonly styles = {
    root: css({
      display: 'grid',
      gridTemplateColumns: 'auto 1fr',
      gap: 'section',
      h: 'screen',
      px: 'section',
      paddingBlockEnd: 'section',
      // Clear of the player badge in the top corner
      paddingBlockStart: '64',
    }),
    hud: css({ display: 'flex', flexDir: 'column', gap: 'stack' }),
    time: css({
      textStyle: 'heading.screen',
      color: 'mode.sprint',
      fontVariantNumeric: 'tabular-nums',
    }),
    stats: css({ display: 'grid', gridTemplateColumns: 'auto auto', gap: 'field' }),
    label: css({ textStyle: 'body.small', layerStyle: 'muted' }),
    value: css({ textStyle: 'body.label', fontVariantNumeric: 'tabular-nums' }),
    stage: css({ pos: 'relative', minH: '0', overflow: 'hidden' }),
    banner: css({
      pos: 'absolute',
      inset: '0',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      textStyle: 'heading.hero',
      color: 'mode.sprint',
      pointerEvents: 'none',
    }),
  };

  private readonly audio = inject(AudioService);
  private readonly activeGame = inject(ActiveGameService);

  constructor() {
    const { audio, activeGame } = this;
    audio.playMusic('game');
    activeGame.start('sprint');
    let destroyed = false;
    let stop: (() => void) | undefined;
    inject(DestroyRef).onDestroy(() => {
      destroyed = true;
      stop?.();
      activeGame.stop();
      audio.playMusic('menu');
    });

    afterNextRender(async () => {
      const stage = this.stage().nativeElement;
      const renderer = await BoardRenderer.create(stage, readPalette(stage));
      if (destroyed) {
        renderer.destroy();
        return;
      }
      stop = this.run(renderer);
    });
  }

  private run(renderer: BoardRenderer): () => void {
    const { handling, controls } = this.settingsStore.settings();
    const session = new GameSession(this.settings(), handling, COUNTDOWN_MS, performance.now());
    let pending: GameEvent[] = [];
    let reported = false;
    let endTimer: ReturnType<typeof setTimeout> | undefined;

    const onAction = (event: ActionEvent): void => {
      if (!event.pressed) {
        pending.push(...session.act(event));
      } else if (event.action === 'restart') {
        clearTimeout(endTimer);
        reported = false;
        session.restart(performance.now());
        this.activeGame.start('sprint');
        this.audio.playMusic('game');
      } else if (event.action === 'back') {
        void this.leave();
      } else {
        pending.push(...session.act(event));
      }
    };
    const stopKeyboard = readKeyboard(controls, onAction);

    let frame = 0;
    let shown = session.state;
    const draw = (now: number): void => {
      const events = [...pending, ...session.update(now)];
      pending = [];
      const { state } = session;
      for (const sound of eventSounds(events, shown, state)) this.audio.play(sound);
      if (state.status === 'won') this.audio.stopMusic();
      shown = state;
      const t = state.endedAt ?? Math.max(state.t, session.gameTime(now));
      renderer.render(state, t, now, events);
      this.showStats(session, now, t);

      if (state.status !== 'playing' && !reported) {
        reported = true;
        this.activeGame.stop();
        const replay = session.replay();
        const summary = summarizeReplay(replay);
        endTimer = setTimeout(() => this.finished.emit({ replay, summary }), END_PAUSE_MS);
      }
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(endTimer);
      stopKeyboard();
      renderer.destroy();
    };
  }

  private async leave(): Promise<void> {
    if (await this.activeGame.confirmLeave()) this.left.emit();
  }

  private showStats(session: GameSession, now: number, t: number): void {
    const { state } = session;
    this.time.set(formatGameTime(t));
    this.remaining.set(bubblesLeft(state));
    this.perSecond.set(shotsPerSecond(state.stats.shots, t).toFixed(2));

    const banner = this.bannerFor(session, now, t);
    if (banner === this.banner()) return;
    const sound = countdownSound(banner);
    if (sound !== null) this.audio.play(sound);
    this.banner.set(banner);
  }

  private bannerFor(session: GameSession, now: number, t: number): string | null {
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
