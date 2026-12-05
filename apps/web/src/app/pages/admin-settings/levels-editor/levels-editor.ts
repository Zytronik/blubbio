import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';
import { type Level, MESSINESS } from '@blubbio/game';
import { LEVEL_LIMITS, type LevelCurves, curvesFromLevels } from '@blubbio/shared';
import { css, cx } from 'styled-system/css';
import { input as inputRecipe } from 'styled-system/recipes';
import { FormButton } from '../../../components/form-button/form-button';
import { choiceLabel, numberOf } from '../choice-labels';
import { LevelsCurves } from '../levels-curves/levels-curves';

type NumberPart = 'from' | 'garbageDelay' | 'pushRows' | 'aimLine' | 'landing' | 'scoreMultiplier';

interface Column {
  part: NumberPart;
  label: string;
  min: number;
  max: number;
}

const COLUMNS: readonly Column[] = [
  { part: 'garbageDelay', label: 'Garbage delay (ms)', ...LEVEL_LIMITS.garbageDelay },
  { part: 'pushRows', label: 'Rows pushed', ...LEVEL_LIMITS.pushRows },
  { part: 'aimLine', label: 'Aim line (%)', ...LEVEL_LIMITS.shown },
  { part: 'landing', label: 'Landing bubble (%)', ...LEVEL_LIMITS.shown },
  { part: 'scoreMultiplier', label: 'Points (%)', ...LEVEL_LIMITS.scoreMultiplier },
];

// Empty: no rows pushed on a timer
function pushEveryOf(text: string): number | null {
  return text.trim() === '' ? null : Number(text);
}

// The levels of a mode, one row each. The setting editor around it shows what's wrong.
@Component({
  selector: 'app-levels-editor',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormButton, LevelsCurves],
  host: { '[class]': 'styles.root' },
  template: `
    <div [class]="styles.scroll">
      <table [class]="styles.table" [attr.aria-labelledby]="labelledBy()">
        <thead>
          <tr>
            <th [class]="styles.cell" scope="col">Level</th>
            <th [class]="styles.cell" scope="col">Starts at (ms or bubbles)</th>
            <th [class]="styles.cell" scope="col">Messiness</th>
            <th [class]="styles.cell" scope="col">Push every (ms)</th>
            @for (column of columns; track column.part) {
              <th [class]="styles.cell" scope="col">{{ column.label }}</th>
            }
            <th [class]="styles.cell" scope="col"><span [class]="styles.hidden">Remove</span></th>
          </tr>
        </thead>
        <tbody>
          @for (level of levels(); track $index; let index = $index, first = $first) {
            <tr>
              <th [class]="styles.cell" scope="row">{{ index + 1 }}</th>
              <td [class]="styles.cell">
                <input
                  #from
                  type="number"
                  [class]="styles.number"
                  [attr.aria-label]="'Level ' + (index + 1) + ' starts at'"
                  [min]="limits.from.min"
                  [max]="limits.from.max"
                  [readOnly]="first"
                  [value]="level.from"
                  (input)="setNumber(index, 'from', from.value)"
                />
              </td>
              <td [class]="styles.cell">
                <select
                  #messiness
                  [class]="styles.select"
                  [attr.aria-label]="'Level ' + (index + 1) + ' messiness'"
                  (change)="setMessiness(index, messiness)"
                >
                  @for (option of messinessOptions; track option) {
                    <option [value]="option" [selected]="option === level.messiness">
                      {{ choiceLabel(option) }}
                    </option>
                  }
                </select>
              </td>
              <td [class]="styles.cell">
                <input
                  #push
                  type="number"
                  placeholder="Off"
                  [class]="styles.number"
                  [attr.aria-label]="'Level ' + (index + 1) + ' push every'"
                  [min]="limits.pushEvery.min"
                  [max]="limits.pushEvery.max"
                  [value]="level.pushEvery ?? ''"
                  (input)="set(index, { pushEvery: pushEveryOf(push.value) })"
                />
              </td>
              @for (column of columns; track column.part) {
                <td [class]="styles.cell">
                  <input
                    #number
                    type="number"
                    [class]="styles.number"
                    [attr.aria-label]="'Level ' + (index + 1) + ' ' + column.label"
                    [min]="column.min"
                    [max]="column.max"
                    [value]="level[column.part]"
                    (input)="setNumber(index, column.part, number.value)"
                  />
                </td>
              }
              <td [class]="styles.cell">
                @if (!first) {
                  <button type="button" appButton tone="ghost" size="sm" (click)="remove(index)">
                    Remove
                  </button>
                }
              </td>
            </tr>
          }
        </tbody>
      </table>
    </div>
    <div [class]="styles.actions">
      @if (levels().length < limits.levels.max) {
        <button type="button" appButton tone="secondary" size="sm" (click)="add()">
          Add a level
        </button>
      }
      @if (curves() === null) {
        <button type="button" appButton tone="secondary" size="sm" (click)="openCurves()">
          Generate from curves
        </button>
      }
    </div>
    @if (curves(); as draft) {
      <app-levels-curves
        [curves]="draft"
        (curvesChange)="curves.set($event)"
        (generated)="changed.emit($event)"
        (closed)="curves.set(null)"
      />
    }
  `,
})
export class LevelsEditor {
  readonly levels = input.required<readonly Level[]>();
  // The id of what names the table
  readonly labelledBy = input.required<string>();
  readonly changed = output<Level[]>();

  protected readonly columns = COLUMNS;
  protected readonly limits = LEVEL_LIMITS;
  protected readonly messinessOptions = MESSINESS;
  protected readonly choiceLabel = choiceLabel;
  protected readonly pushEveryOf = pushEveryOf;
  // Open while it's not null; kept across generations, to tweak and generate again
  protected readonly curves = signal<LevelCurves | null>(null);

  protected readonly styles = {
    root: css({ display: 'flex', flexDir: 'column', gap: 'field', minW: '0' }),
    scroll: css({ overflowX: 'auto' }),
    table: css({ borderCollapse: 'collapse' }),
    cell: css({ px: '4', py: '2', textStyle: 'body.small', textAlign: 'start' }),
    number: cx(inputRecipe(), css({ w: 'numberInput' })),
    select: cx(inputRecipe(), css({ w: 'auto' })),
    hidden: css({ srOnly: true }),
    actions: css({ display: 'flex', flexWrap: 'wrap', gap: 'field' }),
  };

  protected set(index: number, change: Partial<Level>): void {
    this.changed.emit(
      this.levels().map((level, at) => (at === index ? { ...level, ...change } : level)),
    );
  }

  protected setNumber(index: number, part: NumberPart, text: string): void {
    this.set(index, { [part]: numberOf(text) });
  }

  protected setMessiness(index: number, select: HTMLSelectElement): void {
    const messiness = MESSINESS[select.selectedIndex];
    if (messiness) this.set(index, { messiness });
  }

  // A copy of the last level, starting just after it: the admin sets when.
  protected add(): void {
    const levels = this.levels();
    const last = levels.at(-1);
    if (!last) return;
    this.changed.emit([...levels, { ...last, from: last.from + 1 }]);
  }

  // Straight lines through the levels there are, to bend from there
  protected openCurves(): void {
    this.curves.set(curvesFromLevels(this.levels()));
  }

  protected remove(index: number): void {
    this.changed.emit(this.levels().filter((_, at) => at !== index));
  }
}
