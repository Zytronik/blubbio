import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import {
  type GameEvent,
  type GameState,
  bubblesLeft,
  currentLevel,
  shotsPerSecond,
  timeLeft,
} from '@blubbio/game';
import type { SoloMode } from '@blubbio/shared';
import { BoardRenderer } from '@blubbio/visuals';
import { css, cx } from 'styled-system/css';
import { AudioService } from '../../core/audio/audio.service';
import { formatPoints } from '../../core/game/format-result';
import { formatGameTime } from '../../core/game/format-time';
import { countdownSound, eventSounds } from '../../core/game/game-sounds';
import { MODE_TEXT_COLORS } from '../../core/game/mode-colors';
import { aimView } from '../../core/game/aim-view';
import { GameLoader } from '../../core/game/game-loader';
import { readPalette } from '../../core/game/palette';
import { SettingsStore } from '../../core/settings/settings.store';
import { GameLoading } from '../game-loading/game-loading';

export interface GameFrame {
  state: GameState;
  // Game time to show, in ms
  t: number;
  events: GameEvent[];
  banner: string | null;
}

// Where a solo game's frames come from: the player's own game, or one an admin watches.
export interface GameDriver {
  frame(now: number): GameFrame;
}

// "Level 3 ×1.5", only when there's more than one; without points, only the level
function levelLabel(state: GameState): string | null {
  if (state.settings.levels.length < 2) return null;
  const level = String(state.level + 1);
  if (state.settings.score === null) return level;
  return `${level} ×${currentLevel(state).scoreMultiplier / 100}`;
}

@Component({
  selector: 'app-game-stage',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [GameLoading],
  template: `
    <main [class]="styles.root">
      <aside [class]="styles.hud" aria-label="Stats">
        <ng-content />
        <span [class]="timeClass()">{{ time() }}</span>
        <dl [class]="styles.stats">
          @if (remaining() !== null) {
            <dt [class]="styles.label">Left</dt>
            <dd [class]="styles.value">{{ remaining() }}</dd>
          }
          @if (points() !== null) {
            <dt [class]="styles.label">Points</dt>
            <dd [class]="styles.value">{{ points() }}</dd>
          }
          @if (level() !== null) {
            <dt [class]="styles.label">Level</dt>
            <dd [class]="styles.value">{{ level() }}</dd>
          }
          <dt [class]="styles.label">Per second</dt>
          <dd [class]="styles.value">{{ perSecond() }}</dd>
        </dl>
      </aside>
      <div #stage [class]="styles.stage">
        @if (loading() !== 'done') {
          <app-game-loading [failed]="loading() === 'failed'" />
        }
        @if (banner(); as text) {
          <p [class]="bannerClass()" role="status">{{ text }}</p>
        }
      </div>
    </main>
  `,
})
export class GameStage {
  readonly mode = input.required<SoloMode>();
  readonly driver = input.required<GameDriver>();

  private readonly audio = inject(AudioService);
  private readonly loader = inject(GameLoader);
  private readonly settings = inject(SettingsStore);
  private readonly stage = viewChild.required<ElementRef<HTMLElement>>('stage');

  // A time-limited game counts down, the others up.
  protected readonly time = signal(formatGameTime(0));
  protected readonly timeClass = computed(() =>
    cx(this.styles.time, MODE_TEXT_COLORS[this.mode()]),
  );
  protected readonly remaining = signal<number | null>(null);
  protected readonly points = signal<string | null>(null);
  protected readonly level = signal<string | null>(null);
  protected readonly bannerClass = computed(() =>
    cx(this.styles.banner, MODE_TEXT_COLORS[this.mode()]),
  );
  protected readonly perSecond = signal('0.00');
  protected readonly banner = signal<string | null>(null);
  protected readonly loading = signal<'loading' | 'failed' | 'done'>('loading');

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
    time: css({ textStyle: 'heading.screen', fontVariantNumeric: 'tabular-nums' }),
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
      pointerEvents: 'none',
    }),
  };

  constructor() {
    const { audio } = this;
    audio.playMusic('game');
    let destroyed = false;
    let stop: (() => void) | undefined;
    inject(DestroyRef).onDestroy(() => {
      destroyed = true;
      stop?.();
      audio.playMusic('menu');
    });
    afterNextRender(async () => {
      const stage = this.stage().nativeElement;
      try {
        await this.loader.load();
        const renderer = await BoardRenderer.create(
          stage,
          readPalette(stage),
          aimView(this.settings.settings().preview),
        );
        if (destroyed) {
          renderer.destroy();
          return;
        }
        this.loading.set('done');
        stop = this.run(renderer);
      } catch {
        if (!destroyed) this.loading.set('failed');
      }
    });
  }

  // The game asks its driver for the first frame only now, so its countdown starts with the board.
  private run(renderer: BoardRenderer): () => void {
    let frame = 0;
    let shown: GameState | null = null;
    const draw = (now: number): void => {
      const { state, t, events, banner } = this.driver().frame(now);
      if (shown !== null) {
        for (const sound of eventSounds(events, shown, state)) this.audio.play(sound);
      }
      if (state.status === 'won') this.audio.stopMusic();
      shown = state;
      renderer.render(state, t, now, events);
      this.time.set(formatGameTime(timeLeft(state, t) ?? t));
      this.remaining.set(bubblesLeft(state));
      this.points.set(state.settings.score ? formatPoints(state.stats.score) : null);
      this.level.set(levelLabel(state));
      this.perSecond.set(shotsPerSecond(state.stats.shots, t).toFixed(2));
      if (banner !== this.banner()) {
        const sound = countdownSound(banner);
        if (sound !== null) this.audio.play(sound);
        this.banner.set(banner);
      }
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      renderer.destroy();
    };
  }
}
