import {
  ChangeDetectionStrategy,
  Component,
  type ElementRef,
  computed,
  input,
  model,
  signal,
  viewChild,
} from '@angular/core';
import { css } from 'styled-system/css';
import { spinner } from 'styled-system/recipes';
import { MenuSound } from '../../core/audio/menu-sound';

export interface TextOption<Id> {
  id: Id;
  label: string;
}

const STEPS: Readonly<Record<string, number>> = { ArrowDown: 1, ArrowUp: -1 };

let lists = 0;

const stroke = css.raw({
  w: '12',
  flexShrink: '0',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 'thick',
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
});
const turn = css.raw({ transitionProperty: 'transform', transitionDuration: 'fast' });
const toggle = css.raw({
  display: 'inline-flex',
  alignItems: 'center',
  gap: '4',
  minH: 'controlSm',
  px: '4',
  rounded: 'sm',
  whiteSpace: 'nowrap',
  cursor: 'pointer',
  _enabled: { _hover: { color: 'fg.default' }, _expanded: { color: 'fg.default' } },
  _disabled: { opacity: 'inactive', cursor: 'not-allowed' },
});
const option = css.raw({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: '16',
  minH: 'controlSm',
  px: '16',
  rounded: 'full',
  whiteSpace: 'nowrap',
  cursor: 'pointer',
});

@Component({
  selector: 'app-text-select',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MenuSound],
  host: { '[class]': 'styles.root' },
  template: `
    <button
      #toggle
      type="button"
      role="combobox"
      appMenuSound
      aria-haspopup="listbox"
      [attr.aria-label]="label()"
      [attr.aria-expanded]="open()"
      [attr.aria-controls]="open() ? listId : null"
      [attr.aria-activedescendant]="open() ? listId + '-' + active() : null"
      [attr.aria-busy]="pending() || null"
      [disabled]="disabled()"
      [class]="outlined() ? styles.outlined : styles.toggle"
      (mousedown)="$event.preventDefault()"
      (click)="open() ? close() : show()"
      (keydown)="onKey($event)"
      (blur)="close()"
    >
      {{ chosen()?.label }}
      @if (pending()) {
        <span [class]="spinnerStyles" aria-hidden="true"></span>
      } @else {
        <svg viewBox="0 0 12 8" aria-hidden="true" [class]="open() ? styles.arrowUp : styles.arrow">
          <path d="M2 2l4 4 4-4" />
        </svg>
      }
    </button>
    @if (open()) {
      <ul role="listbox" [id]="listId" [attr.aria-label]="label()" [class]="styles.list">
        @for (option of options(); track option.id; let index = $index) {
          <li
            appMenuSound
            role="option"
            [id]="listId + '-' + index"
            [attr.aria-selected]="option.id === selected()"
            [class]="index === active() ? styles.active : styles.option"
            (pointerenter)="active.set(index)"
            (pointerdown)="$event.preventDefault()"
            (click)="choose(index)"
          >
            {{ option.label }}
            @if (option.id === selected()) {
              <svg viewBox="0 0 12 10" aria-hidden="true" [class]="styles.check">
                <path d="M1.5 5.5l3 3 6-7" />
              </svg>
            }
          </li>
        }
      </ul>
    }
  `,
})
export class TextSelect<Id extends string | number> {
  readonly label = input.required<string>();
  readonly options = input.required<readonly TextOption<Id>[]>();
  readonly selected = model.required<Id>();
  readonly disabled = input(false);
  readonly pending = input(false);
  readonly outlined = input(false);

  private readonly toggle = viewChild<ElementRef<HTMLButtonElement>>('toggle');
  protected readonly listId = `text-select-${lists++}`;
  protected readonly open = signal(false);
  protected readonly active = signal(0);
  protected readonly chosen = computed(() =>
    this.options().find(({ id }) => id === this.selected()),
  );

  protected readonly spinnerStyles = spinner();
  protected readonly styles = {
    root: css({
      pos: 'relative',
      display: 'inline-flex',
      alignItems: 'center',
      textStyle: 'galaxy.label',
      color: 'fg.muted',
    }),
    toggle: css(toggle),
    outlined: css(toggle, {
      gap: '8',
      minH: 'control',
      px: '20',
      rounded: 'full',
      borderWidth: 'thick',
      borderStyle: 'solid',
      borderColor: 'border.subtle',
      color: 'fg.default',
      _enabled: { _hover: { borderColor: 'fg.default' } },
    }),
    arrow: css(stroke, turn),
    arrowUp: css(stroke, turn, { transform: 'rotate(180deg)' }),
    list: css({
      pos: 'absolute',
      insetBlockStart: 'token(sizes.full)',
      start: { base: '0', _wide: 'auto' },
      end: { _wide: '0' },
      zIndex: 'overlay',
      display: 'flex',
      flexDir: 'column',
      gap: '4',
      p: '8',
      bg: 'bg.surface',
      color: 'fg.default',
      borderWidth: 'thick',
      borderStyle: 'solid',
      borderColor: 'border.strong',
      rounded: 'toast',
      animation: 'slideIn',
    }),
    option: css(option),
    active: css(option, { layerStyle: 'run', '--depth': '45%' }),
    check: css(stroke, { color: { base: '[var(--planet)]', _paper: 'fg.default' } }),
  };

  protected show(): void {
    this.toggle()?.nativeElement.focus();
    this.active.set(
      Math.max(
        0,
        this.options().findIndex(({ id }) => id === this.selected()),
      ),
    );
    this.open.set(true);
  }

  protected close(): void {
    this.open.set(false);
  }

  protected choose(index: number): void {
    const picked = this.options()[index];
    if (picked) this.selected.set(picked.id);
    this.close();
  }

  protected onKey(event: KeyboardEvent): void {
    const step = STEPS[event.key];
    if (!this.open()) {
      if (step === undefined) return;
      event.preventDefault();
      this.show();
      return;
    }
    if (event.key === 'Tab') return;
    event.preventDefault();
    event.stopPropagation();
    const last = this.options().length - 1;
    if (step !== undefined) this.active.update((at) => Math.min(last, Math.max(0, at + step)));
    else if (event.key === 'Home') this.active.set(0);
    else if (event.key === 'End') this.active.set(last);
    else if (event.key === 'Escape') this.close();
    else if (event.key === 'Enter' || event.key === ' ') this.choose(this.active());
  }
}
