import { ChangeDetectionStrategy, Component, computed, input, model } from '@angular/core';
import { checkbox, setting, spinner } from 'styled-system/recipes';
import { MenuSound } from '../../core/audio/menu-sound';

const ROW = setting();
const INLINE = setting({ inline: true });

let nextCheckboxId = 0;

@Component({
  selector: 'app-checkbox-field',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MenuSound],
  host: { '[class]': 'styles().root' },
  template: `
    <div [class]="styles().text">
      <label [for]="id" [class]="styles().label">{{ label() }}</label>
      @if (hint()) {
        <span [class]="styles().hint">{{ hint() }}</span>
      }
    </div>
    <div [class]="styles().control">
      <input
        appMenuSound
        type="checkbox"
        [id]="id"
        [class]="box"
        [checked]="checked()"
        [disabled]="disabled() || pending()"
        [attr.aria-busy]="pending() || null"
        (change)="toggle($event)"
      />
      @if (pending()) {
        <span [class]="spinnerStyles" aria-hidden="true"></span>
      }
    </div>
  `,
})
export class CheckboxField {
  readonly label = input.required<string>();
  readonly hint = input<string>();
  readonly disabled = input(false);
  readonly pending = input(false);
  readonly inline = input(false);
  readonly checked = model.required<boolean>();

  protected readonly id = `checkbox-${nextCheckboxId++}`;
  protected readonly styles = computed(() => (this.inline() ? INLINE : ROW));
  protected readonly box = checkbox();
  protected readonly spinnerStyles = spinner();

  protected toggle(event: Event): void {
    if (event.target instanceof HTMLInputElement) this.checked.set(event.target.checked);
  }
}
