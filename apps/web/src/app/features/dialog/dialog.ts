import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { modal } from 'styled-system/recipes';
import { FormButton } from '../../ui/form-button/form-button';

let nextDialogId = 0;

@Component({
  selector: 'app-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormButton],
  host: { '(document:keydown.escape)': 'close($event)' },
  template: `
    @if (open()) {
      <div [class]="styles.backdrop" (click)="closed.emit()">
        <div
          [class]="styles.content"
          role="dialog"
          aria-modal="true"
          [attr.aria-labelledby]="titleId"
          (click)="$event.stopPropagation()"
        >
          <div [class]="styles.header">
            <h2 [id]="titleId" [class]="styles.title">{{ title() }}</h2>
            <button
              type="button"
              appButton
              tone="ghost"
              size="sm"
              aria-label="Close"
              (click)="closed.emit()"
            >
              &times;
            </button>
          </div>
          <div [class]="styles.body"><ng-content /></div>
        </div>
      </div>
    }
  `,
})
export class Dialog {
  readonly open = input.required<boolean>();
  readonly title = input.required<string>();
  readonly closed = output();

  protected readonly styles = modal();
  protected readonly titleId = `dialog-${nextDialogId++}`;

  // Taken here, so the key doesn't also go back a page.
  protected close(event: Event): void {
    if (!this.open()) return;
    event.preventDefault();
    this.closed.emit();
  }
}
