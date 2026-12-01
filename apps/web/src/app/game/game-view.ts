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
import type { GameEvent, GameSettings, GameStats } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { AudioService } from '../audio/audio.service';
import { SettingsStore } from '../settings/settings.store';
import { BoardRenderer } from './board-renderer';
import { formatGameTime } from './format-time';
import { GameSession } from './game-session';
import { type ActionEvent, readKeyboard } from './keyboard';

export interface GameResult {
  status: 'won' | 'lost';
  /** Game time it ended at: a sprint's time */
  time: number;
  stats: GameStats;
}

/** v2's countdown: 3, 2, 1, then Go! while the game already runs, a quarter of 1.2 s each */
const COUNTDOWN_STEP_MS = 300;
const COUNTDOWN_STEPS = ['3', '2', '1'];
const COUNTDOWN_MS = COUNTDOWN_STEPS.length * COUNTDOWN_STEP_MS;
/** How long the finished board stays before the results */
const END_PAUSE_MS = 1500;

/**
 * The game itself. Not a route: it runs inside the page of its mode (`/solo/sprint`, a room, ...),
 * so the URL never shows it. Resetting starts a new game right here.
 */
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

  constructor() {
    const audio = inject(AudioService);
    audio.playMusic('game');
    let destroyed = false;
    let stop: (() => void) | undefined;
    inject(DestroyRef).onDestroy(() => {
      destroyed = true;
      stop?.();
      audio.playMusic('menu');
    });

    afterNextRender(async () => {
      const renderer = await BoardRenderer.create(this.stage().nativeElement);
      if (destroyed) {
        renderer.destroy();
        return;
      }
      stop = this.run(renderer);
    });
  }

  /** Runs the game until destroyed; returns what stops it. */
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
      } else if (event.action === 'back') {
        this.left.emit();
      } else {
        pending.push(...session.act(event));
      }
    };
    const stopKeyboard = readKeyboard(controls, onAction);

    let frame = 0;
    const draw = (now: number): void => {
      const events = [...pending, ...session.update(now)];
      pending = [];
      const { state } = session;
      const t = state.endedAt ?? Math.max(state.t, session.gameTime(now));
      renderer.render(state, t, now, events);
      this.showStats(session, now, t);

      if (state.status !== 'playing' && !reported) {
        reported = true;
        const { status, endedAt, stats } = state;
        endTimer = setTimeout(
          () => this.finished.emit({ status, time: endedAt ?? t, stats }),
          END_PAUSE_MS,
        );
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

  private showStats(session: GameSession, now: number, t: number): void {
    const { state } = session;
    const { clearTarget } = state.settings;
    this.time.set(formatGameTime(t));
    this.remaining.set(
      clearTarget === null ? null : Math.max(0, clearTarget - state.stats.cleared),
    );
    this.perSecond.set(t > 0 ? ((state.stats.shots * 1000) / t).toFixed(2) : '0.00');

    const countdownLeft = session.countdownLeft(now);
    if (state.status === 'won') this.banner.set('Finished!');
    else if (state.status === 'lost') this.banner.set('Topped out');
    else if (countdownLeft > 0) {
      const step = Math.floor((COUNTDOWN_MS - countdownLeft) / COUNTDOWN_STEP_MS);
      this.banner.set(COUNTDOWN_STEPS[step] ?? null);
    } else this.banner.set(t < COUNTDOWN_STEP_MS ? 'Go!' : null);
  }
}
