import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import { css } from 'styled-system/css';
import { setting } from 'styled-system/recipes';

let nextCheckboxId = 0;

/** A yes-or-no setting. */
@Component({
  selector: 'app-checkbox-field',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': 'styles.root' },
  template: `
    <div [class]="styles.text">
      <label [for]="id" [class]="styles.label">{{ label() }}</label>
      @if (hint()) {
        <span [class]="styles.hint">{{ hint() }}</span>
      }
    </div>
    <div [class]="styles.control">
      <input
        type="checkbox"
        [id]="id"
        [class]="box"
        [checked]="checked()"
        [disabled]="disabled()"
        (change)="toggle($event)"
      />
    </div>
  `,
})
export class CheckboxField {
  readonly label = input.required<string>();
  readonly hint = input<string>();
  readonly disabled = input(false);
  readonly checked = model.required<boolean>();

  protected readonly id = `checkbox-${nextCheckboxId++}`;
  protected readonly styles = setting();
  protected readonly box = css({
    w: 'spinner',
    h: 'spinner',
    accentColor: 'accent.default',
    cursor: 'pointer',
    _disabled: { cursor: 'not-allowed' },
  });

  protected toggle(event: Event): void {
    if (event.target instanceof HTMLInputElement) this.checked.set(event.target.checked);
  }
}
