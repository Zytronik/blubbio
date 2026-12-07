import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import {
  MESSINESS,
  SPRINT_SETTINGS,
  type AttackRow,
  type Messiness,
  type PointsRow,
} from '@blubbio/game';
import { ATTACK_LIMITS, SCORE_LIMITS } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { input as inputRecipe, table as tableRecipe } from 'styled-system/recipes';
import { choiceLabel, numberOf } from '../../../../core/game/choice-labels';

const COMPACT = tableRecipe({ density: 'compact' });

interface Range {
  min: number;
  max: number;
}

// A column of the table: a number in a range, or a messiness level
export type RulesColumn<Row> =
  | {
      kind: 'number';
      label: string;
      range: Range;
      get: (row: Row) => number;
      set: (row: Row, value: number) => Row;
    }
  | {
      kind: 'messiness';
      label: string;
      get: (row: Row) => Messiness;
      set: (row: Row, value: Messiness) => Row;
    };

export interface RulesTable<Row> {
  bySize: Row[];
  burningBySize: Row[];
  perfectClear: number;
}

export const ATTACK_COLUMNS: readonly RulesColumn<AttackRow>[] = [
  {
    kind: 'number',
    label: 'Rows',
    range: ATTACK_LIMITS.rows,
    get: (row) => row.rows,
    set: (row, rows) => ({ ...row, rows }),
  },
  {
    kind: 'number',
    label: '% per combo',
    range: ATTACK_LIMITS.perCombo,
    get: (row) => row.perCombo,
    set: (row, perCombo) => ({ ...row, perCombo }),
  },
  {
    kind: 'number',
    label: 'Most rows',
    range: ATTACK_LIMITS.rows,
    get: (row) => row.maxRows,
    set: (row, maxRows) => ({ ...row, maxRows }),
  },
  {
    kind: 'messiness',
    label: 'Messiness',
    get: (row) => row.messiness,
    set: (row, messiness) => ({ ...row, messiness }),
  },
  {
    kind: 'messiness',
    label: 'Messiness with a drop',
    get: (row) => row.droppedMessiness,
    set: (row, droppedMessiness) => ({ ...row, droppedMessiness }),
  },
];

export const POINTS_COLUMNS: readonly RulesColumn<PointsRow>[] = [
  {
    kind: 'number',
    label: 'Points',
    range: SCORE_LIMITS.points,
    get: (row) => row.points,
    set: (row, points) => ({ ...row, points }),
  },
  {
    kind: 'number',
    label: 'Per combo',
    range: SCORE_LIMITS.points,
    get: (row) => row.perCombo,
    set: (row, perCombo) => ({ ...row, perCombo }),
  },
];

type List = 'bySize' | 'burningBySize';

const LISTS: readonly { key: List; prefix: string }[] = [
  { key: 'bySize', prefix: '' },
  { key: 'burningBySize', prefix: 'Burning ' },
];

// Admin modes play the default clear size; a lobby that changes it shifts every row.
const CLEAR_SIZE = SPRINT_SETTINGS.rules.clearSize;

// What each clear is worth by its size, plain and by a burning bubble off a wall, and what a
// perfect clear adds: the attack table in rows, the points table in points. The rest of the
// table it's part of stays as it is.
@Component({
  selector: 'app-rules-editor',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': 'styles.root' },
  template: `
    <table [class]="styles.table" [attr.aria-labelledby]="labelledBy()">
      <thead>
        <tr>
          <th [class]="styles.cell" scope="col">Clear</th>
          @for (column of columns(); track column.label) {
            <th [class]="styles.cell" scope="col">{{ column.label }}</th>
          }
        </tr>
      </thead>
      @for (list of lists; track list.key) {
        <tbody>
          @for (row of table()[list.key]; track $index; let index = $index, last = $last) {
            <tr>
              <th [class]="styles.cell" scope="row">{{ sizeLabel(list.prefix, index, last) }}</th>
              @for (column of columns(); track column.label) {
                <td [class]="styles.cell">
                  @if (column.kind === 'number') {
                    <input
                      #amount
                      type="number"
                      [class]="styles.number"
                      [attr.aria-label]="sizeLabel(list.prefix, index, last) + ' ' + column.label"
                      [min]="column.range.min"
                      [max]="column.range.max"
                      [value]="column.get(row)"
                      (input)="setRow(list.key, index, column.set(row, numberOf(amount.value)))"
                    />
                  } @else {
                    <select
                      #messiness
                      [class]="styles.select"
                      [attr.aria-label]="sizeLabel(list.prefix, index, last) + ' ' + column.label"
                      (change)="setMessiness(list.key, index, row, column.set, messiness)"
                    >
                      @for (option of messinessOptions; track option) {
                        <option [value]="option" [selected]="option === column.get(row)">
                          {{ choiceLabel(option) }}
                        </option>
                      }
                    </select>
                  }
                </td>
              }
            </tr>
          }
        </tbody>
      }
      <tbody>
        <tr>
          <th [class]="styles.cell" scope="row">Perfect clear bonus</th>
          <td [class]="styles.cell">
            <input
              #perfect
              type="number"
              aria-label="Perfect clear bonus"
              [class]="styles.number"
              [min]="perfectClear().min"
              [max]="perfectClear().max"
              [value]="table().perfectClear"
              (input)="changed.emit({ ...table(), perfectClear: numberOf(perfect.value) })"
            />
          </td>
        </tr>
      </tbody>
    </table>
  `,
})
export class RulesEditor<Row> {
  readonly table = input.required<RulesTable<Row>>();
  readonly columns = input.required<readonly RulesColumn<Row>[]>();
  readonly perfectClear = input.required<Range>();
  readonly labelledBy = input.required<string>();
  readonly changed = output<RulesTable<Row>>();

  protected readonly lists = LISTS;
  protected readonly messinessOptions = MESSINESS;
  protected readonly numberOf = numberOf;
  protected readonly choiceLabel = choiceLabel;
  protected readonly styles = {
    root: css({ display: 'flex', flexDir: 'column', gap: 'field', overflowX: 'auto' }),
    table: COMPACT.root,
    cell: COMPACT.cell,
    number: inputRecipe({ width: 'number' }),
    select: inputRecipe({ width: 'auto' }),
  };

  // The last row counts for every bigger clear too.
  protected sizeLabel(prefix: string, index: number, last: boolean): string {
    return `${prefix}${CLEAR_SIZE + index}${last ? '+' : ''}`;
  }

  protected setRow(list: List, index: number, row: Row): void {
    const table = this.table();
    this.changed.emit({
      ...table,
      [list]: table[list].map((current, at) => (at === index ? row : current)),
    });
  }

  protected setMessiness(
    list: List,
    index: number,
    row: Row,
    set: (row: Row, value: Messiness) => Row,
    select: HTMLSelectElement,
  ): void {
    const messiness = MESSINESS[select.selectedIndex];
    if (messiness) this.setRow(list, index, set(row, messiness));
  }
}
