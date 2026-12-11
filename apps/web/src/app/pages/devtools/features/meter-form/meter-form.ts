import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { css } from 'styled-system/css';
import { FormButton } from '../../../../ui/form-button/form-button';
import { FieldControl, FormField } from '../../../../ui/form-field/form-field';

@Component({
  selector: 'app-meter-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormButton, FormField, FieldControl, ReactiveFormsModule],
  template: `
    <form [class]="styles.form" (submit)="submit($event)">
      <app-form-field [label]="label()" [hint]="hint()">
        <input
          appFieldControl
          type="number"
          [formControl]="value"
          [min]="min()"
          [max]="max()"
          [placeholder]="current()"
        />
      </app-form-field>
      <button
        type="submit"
        appButton
        size="sm"
        tone="secondary"
        [disabled]="disabled()"
        [pending]="pending()"
      >
        Set
      </button>
    </form>
  `,
})
export class MeterForm {
  readonly label = input.required<string>();
  readonly hint = input.required<string>();
  readonly current = input.required<number>();
  readonly min = input.required<number>();
  readonly max = input.required<number>();
  readonly disabled = input(false);
  readonly pending = input(false);
  readonly set = output<number>();

  protected readonly value = new FormControl<number | null>(null);
  protected readonly styles = {
    form: css({ display: 'flex', flexDir: 'column', alignItems: 'stretch', gap: 'field' }),
  };

  protected submit(event: SubmitEvent): void {
    event.preventDefault();
    const { value } = this.value;
    if (value === null || !Number.isInteger(value)) return;
    this.set.emit(value);
    this.value.reset();
  }
}
