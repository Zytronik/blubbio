import {
  ChangeDetectionStrategy,
  Component,
  type ElementRef,
  afterNextRender,
  inject,
  signal,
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
import { bubbleColors } from '../../../../core/game/palette';
import { practiceSettings } from '../../../../core/game/practice';
import { SettingsStore } from '../../../../core/settings/settings.store';
import { GameSession } from '../../../../core/game/game-session';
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
        <p [class]="styles.overlay">
          <span [class]="styles.label">Click to try your settings</span>
        </p>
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
  private readonly stage = viewChild.required<ElementRef<HTMLElement>>('stage');
  private readonly boards = new MountedBoards<BoardRenderer>();

  protected readonly loading = signal<'loading' | 'failed' | 'done'>('loading');
  protected readonly focused = signal(false);

  protected readonly styles = {
    root: css({ display: 'flex', flexDir: 'column', gap: 'field', w: 'practiceBoard' }),
    stage: css({
      pos: 'relative',
      h: 'practiceBoardHeight',
      bg: 'bg.canvas',
      rounded: 'md',
      borderWidth: 'thin',
      borderStyle: 'solid',
      borderColor: 'border.subtle',
      _focus: { borderColor: 'accent.default', ring: 'none' },
    }),
    overlay: css({
      pos: 'absolute',
      insetX: '0',
      insetBlockEnd: '16',
      display: 'flex',
      justifyContent: 'center',
      pointerEvents: 'none',
    }),
    label: css({ px: '12', py: '4', bg: 'bg.overlay', rounded: 'full', textStyle: 'body.label' }),
    hint: css({ textStyle: 'body.small', layerStyle: 'muted' }),
  };

  constructor() {
    afterNextRender(() => void this.start());
  }

  private async start(): Promise<void> {
    const stage = this.stage().nativeElement;
    try {
      const [{ settings }] = await Promise.all([
        this.gameSettings.current('highscore'),
        this.loader.load(),
      ]);
      await this.boards.mount(
        async () => [await this.loader.board(stage)],
        (renderers) => {
          this.loading.set('done');
          return this.run(stage, renderers, practiceSettings(settings));
        },
      );
    } catch {
      this.loading.set('failed');
    }
  }

  private run(
    stage: HTMLElement,
    renderers: readonly BoardRenderer[],
    settings: GameSettings,
  ): () => void {
    let applied = this.store.settings();
    const session = new GameSession(settings, applied.handling, 0, performance.now());
    let pending: GameEvent[] = [];
    const onAction = (event: ActionEvent): void => {
      if (event.pressed && event.action === 'restart') session.restart(performance.now());
      else if (event.action !== 'back') pending.push(...session.act(event));
    };
    let stopKeys = readKeyboard(applied.controls, onAction, stage);

    const stopFrames = drawBoards(this.audio, renderers, (now) => {
      const current = this.store.settings();
      session.useHandling(current.handling);
      if (current.controls !== applied.controls) {
        stopKeys();
        stopKeys = readKeyboard(current.controls, onAction, stage);
      }
      if (current.bubbles !== applied.bubbles) {
        const colors = bubbleColors(stage, current.bubbles);
        for (const renderer of renderers) renderer.recolor(colors);
      }
      applied = current;

      const events = [...pending, ...session.update(now)];
      pending = [];
      const { state } = session;
      if (state.endedAt !== null && session.gameTime(now) >= state.endedAt + RESTART_MS) {
        session.restart(now);
      }
      return {
        boards: [state],
        times: [state.endedAt ?? session.gameTime(now)],
        events: [events],
        muted: !this.focused(),
      };
    });
    return () => {
      stopFrames();
      stopKeys();
    };
  }
}
