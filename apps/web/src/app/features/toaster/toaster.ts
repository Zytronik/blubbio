import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { css } from 'styled-system/css';
import { ToastMessage } from '../toast/toast';
import { ActiveGameService } from '../../core/game/active-game.service';
import { ToastStore } from '../../core/toasts/toast.store';

const TOASTS = css.raw({
  pos: 'fixed',
  insetX: '16',
  zIndex: 'toast',
  display: 'flex',
  flexDir: 'column',
  alignItems: 'center',
  gap: '8',
  pointerEvents: 'none',
});

@Component({
  selector: 'app-toaster',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ToastMessage],
  template: `
    <div [class]="activeGame.playing() ? styles.inGame : styles.root" aria-live="polite">
      @for (toast of toasts.toasts(); track toast.id) {
        <app-toast [toast]="toast" (dismissed)="toasts.dismiss(toast.id)" />
      }
    </div>
  `,
})
export class Toaster {
  protected readonly toasts = inject(ToastStore);
  protected readonly activeGame = inject(ActiveGameService);
  protected readonly styles = {
    root: css(TOASTS, { insetBlockEnd: '16' }),
    inGame: css(TOASTS, { insetBlockStart: '16' }),
  };
}
