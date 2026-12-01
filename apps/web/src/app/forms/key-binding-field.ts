import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { KEYS_PER_ACTION } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { setting } from 'styled-system/recipes';
import { FormButton } from './form-button';

const KEY_NAMES: Readonly<Record<string, string>> = {
  ArrowLeft: '←',
  ArrowRight: '→',
  ArrowUp: '↑',
  ArrowDown: '↓',
  Escape: 'Esc',
  ShiftLeft: 'Left Shift',
  ShiftRight: 'Right Shift',
  ControlLeft: 'Left Ctrl',
  ControlRight: 'Right Ctrl',
  AltLeft: 'Left Alt',
  AltRight: 'Right Alt',
  MetaLeft: 'Left Meta',
  MetaRight: 'Right Meta',
};

/** `KeyA` → `A`, `Digit1` → `1`, `Numpad1` → `Num 1` */
function keyName(code: string): string {
  return KEY_NAMES[code] ?? code.replace(/^(Key|Digit)/, '').replace(/^Numpad(.+)$/, 'Num $1');
}

/**
 * The keys of one action, in up to three slots. Clicking a slot waits for the next key, which
 * takes it; a right-click clears it.
 */
@Component({
  selector: 'app-key-binding-field',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormButton],
  host: {
    '[class]': 'styles.root',
    '(document:keydown)': 'capture($event)',
  },
  template: `
    <div [class]="styles.text">
      <span [class]="styles.label">{{ label() }}</span>
      @if (hint()) {
        <span [class]="styles.hint">{{ hint() }}</span>
      }
    </div>
    <div [class]="styles.control" role="group" [attr.aria-label]="label()">
      @for (key of slots(); track $index) {
        <button
          type="button"
          appButton
          size="sm"
          [tone]="listening() === $index ? 'primary' : 'secondary'"
          [class]="slot"
          (click)="listen($index)"
          (blur)="stopListening($index)"
          (contextmenu)="clear($event, $index)"
        >
          {{ listening() === $index ? 'Press a key' : key ? keyName(key) : '–' }}
        </button>
      }
      <button
        type="button"
        appButton
        tone="ghost"
        size="sm"
        [disabled]="isDefault()"
        (click)="keysChange.emit(defaultKeys())"
      >
        Reset
      </button>
    </div>
  `,
})
export class KeyBindingField {
  readonly label = input.required<string>();
  readonly hint = input<string>();
  readonly keys = input.required<readonly string[]>();
  readonly defaultKeys = input.required<string[]>();
  readonly keysChange = output<string[]>();

  protected readonly listening = signal<number | null>(null);
  protected readonly slots = computed(() =>
    Array.from({ length: KEYS_PER_ACTION }, (_, index) => this.keys()[index] ?? null),
  );
  protected readonly isDefault = computed(
    () => this.keys().join() === this.defaultKeys().join(),
  );
  protected readonly keyName = keyName;
  protected readonly styles = setting();
  protected readonly slot = css({ minW: 'keySlot' });

  protected listen(index: number): void {
    this.listening.set(this.listening() === index ? null : index);
  }

  protected stopListening(index: number): void {
    if (this.listening() === index) this.listening.set(null);
  }

  protected capture(event: KeyboardEvent): void {
    const index = this.listening();
    if (index === null) return;
    // The key is being bound, so it mustn't also scroll, submit or go back.
    event.preventDefault();
    event.stopPropagation();
    this.listening.set(null);
    this.setSlot(index, event.code);
  }

  protected clear(event: MouseEvent, index: number): void {
    event.preventDefault();
    this.listening.set(null);
    this.setSlot(index, null);
  }

  private setSlot(index: number, code: string | null): void {
    const slots = this.slots().map((key) => (key === code ? null : key));
    slots[index] = code;
    this.keysChange.emit(slots.filter((key): key is string => key !== null));
  }
}
