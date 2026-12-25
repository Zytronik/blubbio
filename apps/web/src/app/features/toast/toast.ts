import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { toast as toastRecipe } from 'styled-system/recipes';
import type { Toast } from '../../core/toasts/toast.store';
import { Ball } from '../../ui/ball/ball';
import { FormButton } from '../../ui/form-button/form-button';

const ICONS: Readonly<Record<Toast['icon'], string>> = {
  alert: 'M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z',
  check: 'M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z',
  game: 'M8 5v14l11-7z',
  link: 'M3.9 12c0-1.7 1.4-3.1 3.1-3.1h4V7H7a5 5 0 0 0 0 10h4v-1.9H7A3.1 3.1 0 0 1 3.9 12zM8 13h8v-2H8zm9-6h-4v1.9h4a3.1 3.1 0 0 1 0 6.2h-4V17h4a5 5 0 0 0 0-10z',
  message:
    'M20 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zm0 4-8 5-8-5V6l8 5 8-5z',
  person: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm0 2c-2.7 0-8 1.3-8 4v2h16v-2c0-2.7-5.3-4-8-4z',
};

@Component({
  selector: 'app-toast',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Ball, FormButton],
  host: { 'data-galaxy': '' },
  template: `
    <div
      data-paper
      [class]="styles[toast().status].root"
      [attr.role]="toast().status === 'error' ? 'alert' : 'status'"
    >
      <div [class]="styles[toast().status].planet">
        <app-ball />
        <svg viewBox="0 0 24 24" aria-hidden="true" [class]="styles[toast().status].icon">
          <path [attr.d]="icons[toast().icon]" />
        </svg>
      </div>
      <div [class]="styles[toast().status].content">
        <p [class]="styles[toast().status].title">{{ toast().title }}</p>
        <p [class]="styles[toast().status].text">{{ toast().text }}</p>
      </div>
      <button
        type="button"
        appButton
        tone="ghost"
        size="sm"
        aria-label="Dismiss"
        (click)="dismissed.emit()"
      >
        &times;
      </button>
    </div>
  `,
})
export class ToastMessage {
  readonly toast = input.required<Toast>();
  readonly dismissed = output();

  protected readonly icons = ICONS;
  protected readonly styles = {
    success: toastRecipe({ status: 'success' }),
    error: toastRecipe({ status: 'error' }),
  };
}
