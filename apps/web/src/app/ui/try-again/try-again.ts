import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { css, cx } from 'styled-system/css';
import { link, spinner } from 'styled-system/recipes';
import { MenuSound } from '../../core/audio/menu-sound';

@Component({
  selector: 'app-try-again',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MenuSound],
  template: `
    <button
      type="button"
      appMenuSound
      [attr.aria-disabled]="pending() || null"
      [attr.aria-busy]="pending() || null"
      [class]="styles.button"
      (click)="pending() || retry.emit()"
    >
      @if (pending()) {
        <span aria-hidden="true" [class]="styles.spinner"></span>
      }
      try again
    </button>
  `,
})
export class TryAgain {
  readonly pending = input(false);
  readonly retry = output();

  protected readonly styles = {
    button: cx(
      link({ tone: 'name', tapArea: true }),
      css({
        display: 'inline-flex',
        alignItems: 'center',
        gap: '4',
        textDecoration: 'underline',
        pointerEvents: 'auto',
      }),
    ),
    spinner: spinner(),
  };
}
