import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { css, cx } from 'styled-system/css';
import { spinner } from 'styled-system/recipes';
import { MenuSound } from '../../../../core/audio/menu-sound';

@Component({
  selector: 'app-vote-button',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MenuSound],
  template: `
    <button
      type="button"
      appMenuSound
      [class]="styles()"
      [attr.aria-pressed]="voted()"
      [attr.aria-label]="label()"
      [attr.aria-busy]="pending() || null"
      [disabled]="disabled() || pending()"
      (click)="toggled.emit(!voted())"
    >
      @if (pending()) {
        <span [class]="spinnerStyles" aria-hidden="true"></span>
      } @else {
        <span aria-hidden="true">▲</span>
      }
      <span>{{ votes() }}</span>
    </button>
  `,
})
export class VoteButton {
  readonly votes = input.required<number>();
  readonly voted = input.required<boolean>();
  readonly title = input.required<string>();
  readonly disabled = input(false);
  readonly pending = input(false);
  readonly toggled = output<boolean>();

  protected readonly styles = computed(() =>
    cx(this.looks.base, this.voted() ? this.looks.voted : this.looks.idle),
  );
  protected readonly looks = {
    base: css({
      display: 'flex',
      flexDir: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '2',
      w: 'control',
      h: 'control',
      flexShrink: '0',
      rounded: 'md',
      textStyle: 'body.label',
      cursor: 'pointer',
      transitionProperty: 'background-color',
      transitionDuration: 'fast',
      _disabled: { opacity: 'inactive', cursor: 'not-allowed' },
    }),
    voted: css({ bg: 'mode.roadmap', color: 'fg.inverted' }),
    idle: css({ bg: 'bg.raised', color: 'fg.default', _hover: { color: 'mode.roadmap' } }),
  };
  protected readonly spinnerStyles = spinner();
  protected readonly label = computed(() =>
    this.voted() ? `Take back your vote for ${this.title()}` : `Vote for ${this.title()}`,
  );
}
