import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import type { SoloMode } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { PAGE_TITLE } from '../../core/galaxy/galaxy-page';

const overline = css.raw({ textStyle: 'galaxy.overline', layerStyle: 'muted' });

@Component({
  selector: 'app-mode-title',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': 'styles.root' },
  template: `
    <p [class]="styles.overline[name()]">{{ menu() }}</p>
    <h1 [class]="styles.name">{{ name() }}</h1>
  `,
})
export class ModeTitle {
  readonly menu = input.required<string>();
  readonly name = input.required<SoloMode | 'rooms' | 'ranked'>();

  protected readonly styles = {
    root: css(PAGE_TITLE, { insetBlockStart: { _wide: 'modeTitleTop' } }),
    overline: {
      sprint: css(overline),
      highscore: css(overline, {
        transform: {
          base: 'translateY(calc(var(--stage) * -6))',
          _wide: 'translateY(calc(var(--stage) * -14))',
        },
      }),
      survival: css(overline),
      rooms: css(overline),
      ranked: css(overline),
    },
    name: css({ textStyle: 'galaxy.mode', layerStyle: 'planetTitle' }),
  };
}
