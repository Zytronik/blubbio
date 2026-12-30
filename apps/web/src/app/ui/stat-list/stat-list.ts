import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { css } from 'styled-system/css';
import type { StatRow } from '../../core/game/stat-rows';

const list = css.raw({
  display: 'grid',
  columnGap: { base: '12', sm: '24' },
  stageGap: 20,
});

const COLUMNS = {
  three: css(list, { gridTemplateColumns: 'repeat(3, auto)' }),
  four: css(list, {
    gridTemplateColumns: { base: 'repeat(2, minmax(0, 1fr))', sm: 'repeat(4, minmax(0, 1fr))' },
  }),
} as const;

@Component({
  selector: 'app-stat-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dl [class]="grids[columns()]">
      @for (stat of stats(); track stat.label) {
        <div [class]="styles.stat">
          <dt [class]="styles.label">{{ stat.label }}</dt>
          <dd [class]="styles.value">{{ stat.value }}</dd>
        </div>
      }
    </dl>
  `,
})
export class StatList {
  readonly stats = input.required<readonly StatRow[]>();
  readonly columns = input.required<keyof typeof COLUMNS>();

  protected readonly grids = COLUMNS;
  protected readonly styles = {
    stat: css({
      display: 'flex',
      flexDir: 'column-reverse',
      justifyContent: 'flex-end',
      stageGap: 8,
      whiteSpace: 'nowrap',
      minW: '0',
    }),
    label: css({ textStyle: 'galaxy.label', fontWeight: 'bold', color: 'fg.muted' }),
    value: css({ textStyle: 'galaxy.action', fontVariantNumeric: 'tabular-nums' }),
  };
}
