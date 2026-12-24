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
import type { BoardRenderer } from '@blubbio/visuals';
import { css, cx } from 'styled-system/css';
import { AudioService } from '../../core/audio/audio.service';
import { formatPoints } from '../../core/game/format-result';
import { formatGameTime } from '../../core/game/format-time';
import { drawBoards } from '../../core/game/boards';
import { countdownSound } from '../../core/game/game-sounds';
import { MODE_TEXT_COLORS } from '../../core/game/mode-colors';
import { GameLoader } from '../../core/game/game-loader';
import { PlayerName } from '../player-name/player-name';
import { GameLoading } from '../../ui/game-loading/game-loading';
import { MountedBoards } from '../../core/game/mounted-boards';

export interface GameFrame {
  state: GameState;
  t: number;
  events: GameEvent[];
  banner: string | null;
}

export interface GameDriver {
  frame(now: number): GameFrame;
}

function levelLabel(state: GameState): string | null {
  if (state.settings.levels.length < 2) return null;
  const level = String(state.level + 1);
  if (state.settings.score === null) return level;
  return `${level} ×${currentLevel(state).scoreMultiplier / 100}`;
}

@Component({
  selector: 'app-game-stage',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [GameLoading, PlayerName],
  template: `
    <main [class]="styles.root">
      <aside [class]="styles.hud" aria-label="Stats">
        <ng-content />
        <span [class]="timeClass()">{{ time() }}</span>
        @if (points(); as shown) {
          <p [class]="styles.score">
            <span [class]="styles.label">Points</span>
            <span [class]="styles.points">{{ shown }}</span>
          </p>
        }
        <dl [class]="styles.stats">
          @if (remaining() !== null) {
            <dt [class]="styles.label">Left</dt>
            <dd [class]="styles.value">{{ remaining() }}</dd>
          }
          @if (level() !== null) {
            <dt [class]="styles.label">Level</dt>
            <dd [class]="styles.value">{{ level() }}</dd>
          }
          <dt [class]="styles.label">Per second</dt>
          <dd [class]="styles.value">{{ perSecond() }}</dd>
        </dl>
      </aside>
      <div [class]="styles.board">
        <div #stage [class]="styles.stage">
          @if (loading() !== 'done') {
            <app-game-loading [failed]="loading() === 'failed'" />
          }
          @if (banner(); as text) {
            <p [class]="bannerClass()" role="status">{{ text }}</p>
          }
        </div>
        <h2 [class]="styles.name">
          <app-player-name [username]="player()" [plain]="own()" [cardAbove]="true" />
        </h2>
      </div>
    </main>
  `,
})
export class GameStage {
  readonly mode = input.required<SoloMode>();
  readonly driver = input.required<GameDriver>();
  readonly player = input.required<string>();
  readonly own = input(false);

  private readonly audio = inject(AudioService);
  private readonly loader = inject(GameLoader);
  private readonly stage = viewChild.required<ElementRef<HTMLElement>>('stage');

  protected readonly time = signal(formatGameTime(0));
  protected readonly points = signal<string | null>(null);
  protected readonly timeClass = computed(() =>
    cx(
      this.points() === null ? this.styles.time : this.styles.scoreTime,
      MODE_TEXT_COLORS[this.mode()],
    ),
  );
  protected readonly remaining = signal<number | null>(null);
  protected readonly level = signal<string | null>(null);
  protected readonly bannerClass = computed(() =>
    cx(this.styles.banner, MODE_TEXT_COLORS[this.mode()]),
  );
  protected readonly perSecond = signal('0.00');
  protected readonly banner = signal<string | null>(null);
  private readonly boards = new MountedBoards<BoardRenderer>();
  protected readonly loading = signal<'loading' | 'failed' | 'done'>('loading');

  protected readonly styles = {
    root: css({
      display: 'grid',
      gridTemplateColumns: 'auto 1fr',
      gap: 'section',
      h: 'screen',
      px: 'section',
      paddingBlockEnd: 'section',
      paddingBlockStart: '64',
    }),
    hud: css({ display: 'flex', flexDir: 'column', gap: 'stack' }),
    time: css({ textStyle: 'heading.screen', fontVariantNumeric: 'tabular-nums' }),
    scoreTime: css({ textStyle: 'heading.score', fontVariantNumeric: 'tabular-nums' }),
    score: css({ display: 'flex', flexDir: 'column' }),
    points: css({ textStyle: 'heading.score', fontVariantNumeric: 'tabular-nums' }),
    stats: css({ display: 'grid', gridTemplateColumns: 'auto auto', gap: 'field' }),
    label: css({ textStyle: 'body.small', layerStyle: 'muted' }),
    value: css({ textStyle: 'body.label', fontVariantNumeric: 'tabular-nums' }),
    board: css({ display: 'flex', flexDir: 'column', gap: 'field', minH: '0' }),
    name: css({ display: 'flex', justifyContent: 'center', textStyle: 'body.label' }),
    stage: css({ pos: 'relative', flex: '1', minH: '0', overflow: 'hidden' }),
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
    inject(DestroyRef).onDestroy(() => audio.playMusic('menu'));
    afterNextRender(() => {
      this.boards
        .mount(
          async () => [await this.loader.board(this.stage().nativeElement)],
          (renderers) => {
            this.loading.set('done');
            return this.run(renderers);
          },
        )
        .catch(() => this.loading.set('failed'));
    });
  }

  private run(renderers: readonly BoardRenderer[]): () => void {
    return drawBoards(this.audio, renderers, (now) => {
      const { state, t, events, banner } = this.driver().frame(now);
      if (state.status === 'won') this.audio.stopMusic();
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
      return { boards: [state], times: [t], events: [events], muted: false };
    });
  }
}
