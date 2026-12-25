import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { css } from 'styled-system/css';
import { ToastMessage } from '../toast/toast';
import { ToastStore } from '../../core/toasts/toast.store';

@Component({
  selector: 'app-toaster',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ToastMessage],
  template: `
    <div [class]="styles" aria-live="polite">
      @for (toast of toasts.toasts(); track toast.id) {
        <app-toast [toast]="toast" (dismissed)="toasts.dismiss(toast.id)" />
      }
    </div>
  `,
})
export class Toaster {
  protected readonly toasts = inject(ToastStore);
  protected readonly styles = css({
    pos: 'fixed',
    insetX: '16',
    insetBlockEnd: '16',
    zIndex: 'toast',
    display: 'flex',
    flexDir: 'column',
    alignItems: 'flex-end',
    gap: '16',
    pointerEvents: 'none',
  });
}
