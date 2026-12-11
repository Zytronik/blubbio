import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { type Cell, RAINBOW } from '@blubbio/game';
import { css } from 'styled-system/css';
import { MenuSound } from '../../../../core/audio/menu-sound';

export interface RowBubble {
  label: string;
  cell: Cell;
  selected?: boolean;
  disabled?: boolean;
}

@Component({
  selector: 'app-bubble-row',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MenuSound],
  template: `
    <div
      role="group"
      [attr.aria-label]="label()"
      [attr.aria-busy]="pending() || null"
      [class]="offset() ? styles.offsetRow : styles.row"
    >
      @for (bubble of bubbles(); track $index) {
        <button
          type="button"
          appMenuSound
          [attr.aria-label]="bubble.label"
          [attr.aria-pressed]="bubble.selected ?? null"
          [disabled]="disabled() || pending() || bubble.disabled"
          [class]="styles.bubble"
          (pointerdown)="press($event, $index)"
          (pointerenter)="drag($event, $index)"
          (click)="keyboardClick($event, $index)"
        >
          <svg viewBox="-10 -10 20 20" aria-hidden="true" [class]="styles.svg">
            @if (bubble.cell === null) {
              <circle r="7" [class]="styles.empty" />
            } @else if (bubble.cell === rainbow) {
              <circle r="8" [class]="styles.rainbow" />
              <circle r="3" [class]="styles.mark" />
            } @else {
              <circle r="8" [attr.fill]="colors()[bubble.cell] ?? null" [class]="styles.filled" />
            }
          </svg>
        </button>
      }
    </div>
  `,
})
export class BubbleRow {
  readonly label = input.required<string>();
  readonly bubbles = input.required<readonly RowBubble[]>();
  readonly colors = input.required<readonly string[]>();
  readonly offset = input(false);
  readonly disabled = input(false);
  readonly pending = input(false);
  readonly picked = output<number>();

  protected readonly rainbow = RAINBOW;

  protected press(event: PointerEvent, index: number): void {
    if (event.button !== 0) return;
    event.preventDefault();
    this.picked.emit(index);
  }

  protected drag(event: PointerEvent, index: number): void {
    if (event.buttons === 1) this.picked.emit(index);
  }

  protected keyboardClick(event: MouseEvent, index: number): void {
    if (event.detail === 0) this.picked.emit(index);
  }

  protected readonly styles = {
    row: css({ display: 'flex', flexWrap: 'wrap', gap: '2' }),
    offsetRow: css({ display: 'flex', gap: '2', ps: '16' }),
    bubble: css({
      display: 'grid',
      placeItems: 'center',
      w: 'controlSm',
      h: 'controlSm',
      touchAction: 'none',
      p: '0',
      rounded: 'full',
      cursor: 'pointer',
      bg: 'bg.clear',
      borderWidth: 'thin',
      borderStyle: 'solid',
      borderColor: 'border.clear',
      '&[aria-pressed=true]': { borderColor: 'fg.default' },
      _disabled: { opacity: 'inactive', cursor: 'not-allowed' },
      _focusVisible: { layerStyle: 'focusRing' },
    }),
    svg: css({ w: 'full', h: 'full' }),
    empty: css({ fill: 'none', stroke: 'border.strong', strokeDasharray: '2 2' }),
    filled: css({ stroke: 'border.subtle' }),
    rainbow: css({ fill: 'fg.default' }),
    mark: css({ fill: 'fg.inverted' }),
  };
}
