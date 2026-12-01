import { ChangeDetectionStrategy, Component, input, model, output } from '@angular/core';
import { css } from 'styled-system/css';
import { setting } from 'styled-system/recipes';
import { FormButton } from './form-button';

let nextSliderId = 0;

/** A whole number on a slider, with its value shown and a way back to the default. */
@Component({
  selector: 'app-slider-field',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormButton],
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
        type="range"
        [id]="id"
        [class]="slider"
        [min]="min()"
        [max]="max()"
        step="1"
        [value]="value()"
        [disabled]="disabled()"
        (input)="set($event)"
        (change)="committed.emit(value())"
      />
      <output [for]="id" [class]="number">{{ value() }}{{ unit() }}</output>
      <button
        type="button"
        appButton
        tone="ghost"
        size="sm"
        [disabled]="disabled() || value() === defaultValue()"
        (click)="reset()"
      >
        Reset
      </button>
    </div>
  `,
})
export class SliderField {
  readonly label = input.required<string>();
  readonly hint = input<string>();
  readonly min = input.required<number>();
  readonly max = input.required<number>();
  readonly defaultValue = input.required<number>();
  /** After the value, e.g. ` °/s` */
  readonly unit = input('');
  readonly disabled = input(false);
  readonly value = model.required<number>();
  /** When the player lets go of the slider or resets it */
  readonly committed = output<number>();

  protected readonly id = `slider-${nextSliderId++}`;
  protected readonly styles = setting();
  protected readonly slider = css({
    w: 'slider',
    accentColor: 'accent.default',
    cursor: 'pointer',
  });
  protected readonly number = css({ textStyle: 'body.label' });

  protected set(event: Event): void {
    if (event.target instanceof HTMLInputElement) this.value.set(Number(event.target.value));
  }

  protected reset(): void {
    this.value.set(this.defaultValue());
    this.committed.emit(this.defaultValue());
  }
}
