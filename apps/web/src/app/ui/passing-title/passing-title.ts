import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { css } from 'styled-system/css';
import { PAGE_TITLE } from '../../core/galaxy/galaxy-page';

@Component({
  selector: 'app-passing-title',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': 'styles.root' },
  template: `
    <p [class]="styles.overline">{{ overline() }}</p>
    <h1 [class]="styles.name">{{ name() }}</h1>
  `,
})
export class PassingTitle {
  readonly overline = input.required<string>();
  readonly name = input.required<string>();

  protected readonly styles = {
    root: css(PAGE_TITLE, {
      insetBlockStart: { _wide: 'modeTitleTop' },
      transform: { _wide: 'rotate(-5deg)' },
    }),
    overline: css({ textStyle: 'galaxy.overline', layerStyle: 'muted' }),
    name: css({ textStyle: 'galaxy.page', layerStyle: 'planetTitle' }),
  };
}
