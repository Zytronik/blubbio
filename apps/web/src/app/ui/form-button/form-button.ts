import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { button, spinner } from 'styled-system/recipes';
import { MenuSound } from '../../core/audio/menu-sound';

type ButtonTone = 'primary' | 'secondary' | 'ghost';
type ButtonSize = 'md' | 'sm' | 'round';

@Component({
  selector: 'button[appButton], a[appButton]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  hostDirectives: [{ directive: MenuSound, inputs: ['appMenuSound: sound'] }],
  host: {
    '[class]': 'styles()',
    '[attr.disabled]': '(pending() || disabled()) || null',
    '[attr.aria-busy]': 'pending() || null',
  },
  template: `
    @if (pending()) {
      <span [class]="spinnerStyles" aria-hidden="true"></span>
    }
    <ng-content />
  `,
})
export class FormButton {
  readonly pending = input(false);
  readonly disabled = input(false);
  readonly tone = input<ButtonTone>('primary');
  readonly size = input<ButtonSize>('md');
  readonly block = input(false);

  private readonly variants = {
    primary: {
      md: [
        button({ tone: 'primary', size: 'md' }),
        button({ tone: 'primary', size: 'md', block: true }),
      ],
      sm: [
        button({ tone: 'primary', size: 'sm' }),
        button({ tone: 'primary', size: 'sm', block: true }),
      ],
      round: [
        button({ tone: 'primary', size: 'round' }),
        button({ tone: 'primary', size: 'round', block: true }),
      ],
    },
    secondary: {
      md: [
        button({ tone: 'secondary', size: 'md' }),
        button({ tone: 'secondary', size: 'md', block: true }),
      ],
      sm: [
        button({ tone: 'secondary', size: 'sm' }),
        button({ tone: 'secondary', size: 'sm', block: true }),
      ],
      round: [
        button({ tone: 'secondary', size: 'round' }),
        button({ tone: 'secondary', size: 'round', block: true }),
      ],
    },
    ghost: {
      md: [
        button({ tone: 'ghost', size: 'md' }),
        button({ tone: 'ghost', size: 'md', block: true }),
      ],
      sm: [
        button({ tone: 'ghost', size: 'sm' }),
        button({ tone: 'ghost', size: 'sm', block: true }),
      ],
      round: [
        button({ tone: 'ghost', size: 'round' }),
        button({ tone: 'ghost', size: 'round', block: true }),
      ],
    },
  } satisfies Record<ButtonTone, Record<ButtonSize, [string, string]>>;
  protected readonly styles = computed(
    () => this.variants[this.tone()][this.size()][this.block() ? 1 : 0],
  );
  protected readonly spinnerStyles = spinner();
}
