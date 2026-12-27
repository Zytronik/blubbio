import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { css, cx } from 'styled-system/css';
import { button, input as inputRecipe, setting, spinner } from 'styled-system/recipes';
import { MenuSound } from '../../../../core/audio/menu-sound';

let nextStepperId = 0;

@Component({
  selector: 'app-stepper-field',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MenuSound],
  host: { '[class]': 'row.root' },
  template: `
    <label [for]="id" [class]="row.label">{{ label() }}</label>
    <div [class]="row.control">
      @if (pending()) {
        <span [class]="spinnerStyles" aria-hidden="true"></span>
      }
      <button
        type="button"
        appMenuSound
        [class]="roundButton"
        [attr.aria-label]="label() + ': one less'"
        [disabled]="disabled() || pending() || value() <= min()"
        (click)="stepped.emit(value() - 1)"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" [class]="styles.sign">
          <path d="M5 12h14" />
        </svg>
      </button>
      <input
        #field
        type="number"
        inputmode="numeric"
        step="1"
        [id]="id"
        [class]="styles.number"
        [min]="min()"
        [max]="max()"
        [value]="value()"
        [disabled]="disabled()"
        [readOnly]="pending()"
        [attr.aria-busy]="pending() || null"
        (change)="commit(field)"
        (keydown.escape)="field.value = '' + value()"
      />
      <button
        type="button"
        appMenuSound
        [class]="roundButton"
        [attr.aria-label]="label() + ': one more'"
        [disabled]="disabled() || pending() || value() >= max()"
        (click)="stepped.emit(value() + 1)"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" [class]="styles.sign">
          <path d="M5 12h14M12 5v14" />
        </svg>
      </button>
    </div>
  `,
})
export class StepperField {
  readonly label = input.required<string>();
  readonly min = input.required<number>();
  readonly max = input.required<number>();
  readonly value = input.required<number>();
  readonly disabled = input(false);
  readonly pending = input(false);
  readonly stepped = output<number>();

  protected readonly id = `stepper-${nextStepperId++}`;
  protected readonly row = setting();
  protected readonly spinnerStyles = spinner();
  protected readonly roundButton = button({ tone: 'secondary', size: 'round' });
  protected readonly styles = {
    sign: css({
      w: 'spinner',
      h: 'spinner',
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: 'heavy',
      strokeLinecap: 'round',
    }),
    number: cx(
      inputRecipe({ width: 'number' }),
      css({
        w: 'pill',
        px: '0',
        textAlign: 'center',
        appearance: 'textfield',
        '&::-webkit-inner-spin-button': { appearance: 'none' },
      }),
    ),
  };

  protected commit(field: HTMLInputElement): void {
    const typed = Math.round(field.valueAsNumber);
    field.value = `${this.value()}`;
    if (Number.isNaN(typed)) return;
    const next = Math.min(this.max(), Math.max(this.min(), typed));
    if (next !== this.value()) this.stepped.emit(next);
  }
}
