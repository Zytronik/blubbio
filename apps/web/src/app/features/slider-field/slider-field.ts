import { ChangeDetectionStrategy, Component, computed, input, model, output } from '@angular/core';
import { css } from 'styled-system/css';
import { setting, spinner } from 'styled-system/recipes';
import { FormButton } from '../../ui/form-button/form-button';
import { MenuSound } from '../../core/audio/menu-sound';

const ROW = setting();
const INLINE = setting({ inline: true });

let nextSliderId = 0;

@Component({
  selector: 'app-slider-field',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MenuSound, FormButton],
  host: { '[class]': 'styles().root' },
  template: `
    <div [class]="styles().text">
      <label [for]="id" [class]="styles().label + ' ' + unbroken">{{ label() }}</label>
      @if (hint()) {
        <span [class]="styles().hint">{{ hint() }}</span>
      }
    </div>
    <div [class]="styles().control">
      <input
        appMenuSound
        type="range"
        [id]="id"
        [class]="slider"
        [min]="min()"
        [max]="max()"
        step="1"
        [value]="value()"
        [attr.aria-valuetext]="text()"
        [disabled]="disabled() || pending()"
        [attr.aria-busy]="pending() || null"
        (input)="set($event)"
        (change)="committed.emit(value())"
      />
      <output [for]="id" [class]="number">{{ text() }}</output>
      @if (pending()) {
        <span [class]="spinnerStyles" aria-hidden="true"></span>
      }
      <button
        type="button"
        appButton
        tone="ghost"
        size="sm"
        [disabled]="disabled() || pending() || value() === defaultValue()"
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
  readonly unit = input('');
  readonly format = input<(value: number) => string>();
  readonly disabled = input(false);
  readonly pending = input(false);
  readonly inline = input(false);
  readonly value = model.required<number>();
  readonly committed = output<number>();

  protected readonly id = `slider-${nextSliderId++}`;
  protected readonly text = computed(() => {
    const format = this.format();
    return format ? format(this.value()) : `${this.value()}${this.unit()}`;
  });
  protected readonly styles = computed(() => (this.inline() ? INLINE : ROW));
  protected readonly unbroken = css({ whiteSpace: 'nowrap' });
  protected readonly slider = css({
    w: 'slider',
    _galaxy: { _wide: { stageW: 120 } },
    accentColor: 'accent.default',
    cursor: 'pointer',
    _disabled: { opacity: 'inactive', cursor: 'not-allowed' },
  });
  protected readonly number = css({
    textStyle: 'body.label',
    _galaxy: { textStyle: 'galaxy.label' },
  });
  protected readonly spinnerStyles = spinner();

  protected set(event: Event): void {
    if (event.target instanceof HTMLInputElement) this.value.set(Number(event.target.value));
  }

  protected reset(): void {
    this.value.set(this.defaultValue());
    this.committed.emit(this.defaultValue());
  }
}
