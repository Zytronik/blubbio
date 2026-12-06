import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import type { AttackRule, AttackTable } from '@blubbio/game';
import { ATTACK_LIMITS } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { input as inputRecipe, table as tableRecipe } from 'styled-system/recipes';
import { FormButton } from '../../ui/form-button/form-button';
import { numberOf } from '../../core/game/choice-labels';

const COMPACT = tableRecipe({ density: 'compact' });

interface Range {
  min: number;
  max: number;
}

const PARTS = ['flat', 'perCombo', 'perHalfCombo'] as const satisfies readonly (keyof AttackRule)[];
const PART_LABELS: Readonly<Record<keyof AttackRule, string>> = {
  flat: '',
  perCombo: '× combo',
  perHalfCombo: '× ⌊combo / 2⌋',
};

// What a clear is worth by its size: the attack table in rows, the score table in points. The
// rest of the table it's part of stays as it is.
@Component({
  selector: 'app-rules-editor',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormButton],
  host: { '[class]': 'styles.root' },
  template: `
    <table [class]="styles.table" [attr.aria-labelledby]="labelledBy()">
      <thead>
        <tr>
          <th [class]="styles.cell" scope="col">Clear</th>
          @for (part of parts; track part) {
            <th [class]="styles.cell" scope="col">{{ partLabel(part) }}</th>
          }
          <th [class]="styles.cell" scope="col">
            <span [class]="styles.hidden">Remove</span>
          </th>
        </tr>
      </thead>
      <tbody>
        @for (rule of table().byExtraBubbles; track $index; let index = $index, last = $last) {
          <tr>
            <th [class]="styles.cell" scope="row">{{ extraLabel(index, last) }}</th>
            @for (part of parts; track part) {
              <td [class]="styles.cell">
                <input
                  #amount
                  type="number"
                  [class]="styles.number"
                  [attr.aria-label]="extraLabel(index, last) + ' ' + partLabel(part)"
                  [min]="values().min"
                  [max]="values().max"
                  [value]="rule[part]"
                  (input)="setRule(index, part, amount.value)"
                />
              </td>
            }
            <td [class]="styles.cell">
              @if (table().byExtraBubbles.length > rules.min) {
                <button type="button" appButton tone="ghost" size="sm" (click)="removeRule(index)">
                  Remove
                </button>
              }
            </td>
          </tr>
        }
      </tbody>
    </table>
    <div [class]="styles.footer">
      @if (table().byExtraBubbles.length < rules.max) {
        <button type="button" appButton tone="secondary" size="sm" (click)="addRule()">
          Add a row
        </button>
      }
      <label [class]="styles.check">
        Perfect clear
        <input
          #perfect
          type="number"
          [class]="styles.number"
          [min]="perfectClear().min"
          [max]="perfectClear().max"
          [value]="table().perfectClear"
          (input)="changed.emit({ ...table(), perfectClear: numberOf(perfect.value) })"
        />
      </label>
      <label [class]="styles.check">
        Burning clear off a wall (%)
        <input
          #burning
          type="number"
          [class]="styles.number"
          [min]="burningClear.min"
          [max]="burningClear.max"
          [value]="table().burningClear"
          (input)="changed.emit({ ...table(), burningClear: numberOf(burning.value) })"
        />
      </label>
    </div>
  `,
})
export class RulesEditor {
  readonly table = input.required<AttackTable>();
  // "Rows" or "Points"
  readonly unit = input.required<string>();
  readonly values = input.required<Range>();
  readonly perfectClear = input.required<Range>();
  readonly labelledBy = input.required<string>();
  readonly changed = output<AttackTable>();

  protected readonly parts = PARTS;
  protected readonly rules = ATTACK_LIMITS.rules;
  protected readonly burningClear = ATTACK_LIMITS.burningClear;
  protected readonly numberOf = numberOf;
  protected readonly styles = {
    root: css({ display: 'flex', flexDir: 'column', gap: 'field' }),
    table: COMPACT.root,
    cell: COMPACT.cell,
    number: inputRecipe({ width: 'number' }),
    footer: css({ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'stack' }),
    check: css({ display: 'flex', alignItems: 'center', gap: 'field', textStyle: 'body.small' }),
    hidden: css({ srOnly: true }),
  };

  protected partLabel(part: keyof AttackRule): string {
    return part === 'flat' ? this.unit() : PART_LABELS[part];
  }

  // The last row counts for every bigger clear too.
  protected extraLabel(index: number, last: boolean): string {
    return `+${index}${last ? ' or more' : ''}`;
  }

  protected setRule(index: number, part: keyof AttackRule, text: string): void {
    const table = this.table();
    const byExtraBubbles = table.byExtraBubbles.map((rule, at) =>
      at === index ? { ...rule, [part]: numberOf(text) } : rule,
    );
    this.changed.emit({ ...table, byExtraBubbles });
  }

  protected addRule(): void {
    const table = this.table();
    const last = table.byExtraBubbles.at(-1) ?? { flat: 0, perCombo: 0, perHalfCombo: 0 };
    this.changed.emit({ ...table, byExtraBubbles: [...table.byExtraBubbles, { ...last }] });
  }

  protected removeRule(index: number): void {
    const table = this.table();
    const byExtraBubbles = table.byExtraBubbles.filter((_, at) => at !== index);
    this.changed.emit({ ...table, byExtraBubbles });
  }
}
