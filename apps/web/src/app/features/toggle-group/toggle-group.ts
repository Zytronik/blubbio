import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { css } from 'styled-system/css';
import { FormButton } from '../../ui/form-button/form-button';

export interface ToggleOption<Id> {
  id: Id;
  label: string;
  on: boolean;
  disabled: boolean;
}

@Component({
  selector: 'app-toggle-group',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormButton],
  template: `
    <div role="group" [attr.aria-labelledby]="labelledBy()" [class]="list">
      @for (option of options(); track option.id) {
        <button
          type="button"
          appButton
          size="sm"
          [tone]="option.on ? 'primary' : 'secondary'"
          [attr.aria-pressed]="option.on"
          [disabled]="option.disabled || disabled() || pending() !== null"
          [pending]="pending() === option.id"
          (click)="toggled.emit(option.id)"
        >
          {{ option.label }}
        </button>
      }
    </div>
  `,
})
export class ToggleGroup<Id extends string | number> {
  readonly options = input.required<ToggleOption<Id>[]>();
  readonly labelledBy = input.required<string>();
  readonly disabled = input(false);
  readonly pending = input<Id | null>(null);
  readonly toggled = output<Id>();

  protected readonly list = css({
    display: 'flex',
    flexWrap: 'wrap',
    gap: 'field',
    _galaxy: { rowGap: '12' },
  });
}
