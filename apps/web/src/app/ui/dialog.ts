import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { modal } from 'styled-system/recipes';

let nextDialogId = 0;

/** A dialog with a title and projected content. Closes on the ×, a click outside or Escape. */
@Component({
  selector: 'app-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'open() && closed.emit()' },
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
            <button type="button" [class]="styles.close" aria-label="Close" (click)="closed.emit()">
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
}
