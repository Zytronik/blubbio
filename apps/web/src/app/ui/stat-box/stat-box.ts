import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { css } from 'styled-system/css';
import { spinner } from 'styled-system/recipes';

const box = css.raw({
  display: 'flex',
  flexDir: 'column',
  justifyContent: 'space-between',
  flex: '1',
  minW: '0',
  stagePt: { base: 12, _wide: 10 },
  stagePb: { base: 12, _wide: 10 },
  px: { base: '12', _wide: '16' },
  rounded: 'toast',
  borderWidth: 'thick',
  borderStyle: 'solid',
  borderColor: 'fg.default',
});

export interface Stat {
  value: string;
  note: string;
}

@Component({
  selector: 'app-stat-box',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': 'root()' },
  template: `
    <span [class]="styles.label">{{ label() }}</span>
    @if (stat(); as shown) {
      <span [class]="styles.value">{{ shown.value }}</span>
      <span [class]="styles.note">{{ shown.note }}</span>
    } @else {
      <span [class]="spinnerStyles" aria-hidden="true"></span>
    }
  `,
})
export class StatBox {
  readonly label = input.required<string>();
  readonly stat = input.required<Stat | null>();
  readonly tone = input<'filled' | 'outlined'>('outlined');

  protected readonly spinnerStyles = spinner();
  private readonly roots = {
    filled: css(box, { bg: 'fg.default', color: 'bg.canvas' }),
    outlined: css(box),
  };
  protected readonly root = computed(() => this.roots[this.tone()]);
  protected readonly styles = {
    label: css({ textStyle: 'galaxy.overline', whiteSpace: 'nowrap' }),
    value: css({ textStyle: 'galaxy.action' }),
    note: css({ textStyle: 'galaxy.label', truncate: true }),
  };
}
