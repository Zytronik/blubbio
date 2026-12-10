import {
  ChangeDetectionStrategy,
  Component,
  type ElementRef,
  afterNextRender,
  effect,
  inject,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import type { GameEvent, GameSettings } from '@blubbio/game';
import type { BoardRenderer } from '@blubbio/visuals';
import { css } from 'styled-system/css';
import { AudioService } from '../../../../core/audio/audio.service';
import { drawBoards } from '../../../../core/game/boards';
import { GameLoader } from '../../../../core/game/game-loader';
import { GameSettingsApiService } from '../../../../core/game/game-settings-api.service';
import { type ActionEvent, readKeyboard } from '../../../../core/game/keyboard';
import { MountedBoards } from '../../../../core/game/mounted-boards';
import { readPalette } from '../../../../core/game/palette';
import { practiceSettings } from '../../../../core/game/practice';
import { SettingsStore } from '../../../../core/settings/settings.store';
import { Delay } from '../../../../core/time/timers';
import { GameSession } from '../../../../features/game-view/game-session';
import { GameLoading } from '../../../../ui/game-loading/game-loading';

const RESTART_MS = 1000;

@Component({
  selector: 'app-practice-board',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [GameLoading],
  host: { '[class]': 'styles.root' },
  template: `
    <div
      #stage
      tabindex="0"
      role="application"
      aria-label="Practice board"
      aria-describedby="practice-hint"
      [class]="styles.stage"
      (focus)="focused.set(true)"
      (blur)="focused.set(false)"
    >
      @if (loading() !== 'done') {
        <app-game-loading [failed]="loading() === 'failed'" />
      } @else if (!focused()) {
        <p [class]="styles.overlay">Click to try your settings</p>
      }
    </div>
    <p id="practice-hint" [class]="styles.hint">
      Plays with your controls, handling and bubble colors as you change them. There's no goal: it
      starts over when you top out, or when you press restart.
    </p>
  `,
})
export class PracticeBoard {
  private readonly loader = inject(GameLoader);
  private readonly gameSettings = inject(GameSettingsApiService);
  private readonly store = inject(SettingsStore);
  private readonly audio = inject(AudioService);
  private readonly stage = viewChild<ElementRef<HTMLElement>>('stage');
  private readonly boards = new MountedBoards<BoardRenderer>();
  private readonly restartDelay = new Delay();

  private settings: GameSettings | null = null;
  private session: GameSession | null = null;
  private renderer: BoardRenderer | null = null;
  private pending: GameEvent[] = [];
  private restarting = false;

  protected readonly loading = signal<'loading' | 'failed' | 'done'>('loading');
  protected readonly focused = signal(false);

  protected readonly styles = {
    root: css({ display: 'flex', flexDir: 'column', gap: 'field' }),
    stage: css({
      pos: 'relative',
      h: 'practiceBoard',
      bg: 'bg.canvas',
      rounded: 'md',
      borderWidth: 'thin',
      borderStyle: 'solid',
      borderColor: 'border.subtle',
      _focus: { borderColor: 'accent.default', ring: 'none' },
    }),
    overlay: css({
      pos: 'absolute',
      inset: '0',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      bg: 'bg.overlay',
      textStyle: 'body.label',
      pointerEvents: 'none',
    }),
    hint: css({ textStyle: 'body.small', layerStyle: 'muted' }),
  };

  constructor() {
    afterNextRender(() => {
      const stage = this.stage()?.nativeElement;
      if (!stage) return;
      this.boards
        .mount(
          async () => {
            const [{ settings }, renderer] = await Promise.all([
              this.gameSettings.current('highscore'),
              this.loader.board(stage),
            ]);
            this.settings = practiceSettings(settings);
            return [renderer];
          },
          ([renderer]) => {
            this.loading.set('done');
            if (!renderer) return (): void => undefined;
            this.renderer = renderer;
            return this.run(renderer);
          },
        )
        .catch(() => this.loading.set('failed'));
    });
    effect((onCleanup) => {
      const stage = this.stage()?.nativeElement;
      const { controls } = this.store.settings();
      if (!stage) return;
      onCleanup(readKeyboard(controls, (event) => this.onAction(event), stage));
    });
    effect(() => {
      const { bubbles } = this.store.settings();
      untracked(() => {
        const stage = this.stage()?.nativeElement;
        if (stage && this.renderer) this.renderer.recolor(readPalette(stage, bubbles).bubbles);
      });
    });
  }

  private onAction(event: ActionEvent): void {
    const { session } = this;
    if (!session) return;
    if (event.pressed && event.action === 'restart') this.restart();
    else if (event.action !== 'back') this.pending.push(...session.act(event));
  }

  private restart(): void {
    this.restartDelay.cancel();
    this.restarting = false;
    this.session?.restart(performance.now());
  }

  private run(renderer: BoardRenderer): () => void {
    return drawBoards(this.audio, [renderer], (now) => {
      const { settings } = this;
      if (!settings) return null;
      this.session ??= new GameSession(settings, this.store.settings().handling, 0, now);
      const { session } = this;
      session.useHandling(this.store.settings().handling);
      const events = [...this.pending, ...session.update(now)];
      this.pending = [];
      const { state } = session;
      if (state.status !== 'playing' && !this.restarting) {
        this.restarting = true;
        this.restartDelay.run(RESTART_MS, () => this.restart());
      }
      return {
        boards: [state],
        times: [state.endedAt ?? session.gameTime(now)],
        events: [events],
        muted: !this.focused(),
      };
    });
  }
}
