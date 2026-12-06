import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { toast as toastRecipe } from 'styled-system/recipes';
import type { Toast } from '../../core/toasts/toast.store';
import { FormButton } from '../../ui/form-button/form-button';

@Component({
  selector: 'app-toast',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormButton],
  template: `
    <div
      [class]="styles[toast().status].root"
      [attr.role]="toast().status === 'error' ? 'alert' : 'status'"
    >
      <p [class]="styles[toast().status].text">{{ toast().text }}</p>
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

  protected readonly styles = {
    success: toastRecipe({ status: 'success' }),
    error: toastRecipe({ status: 'error' }),
  };
}
