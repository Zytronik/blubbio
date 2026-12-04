import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import {
  MESSINESS,
  type AttackRule,
  type AttackTable,
  type Messiness,
  type MessinessTable,
} from '@blubbio/game';
import { ATTACK_LIMITS, MESSINESS_LIMITS, type SettingField, settingError } from '@blubbio/shared';
import { css, cx } from 'styled-system/css';
import { input as inputRecipe, setting } from 'styled-system/recipes';
import { FormButton } from '../../../components/form-button/form-button';

const CHOICE_LABELS: Readonly<Record<string, string>> = {
  copyClean: 'Copy clean',
  clean: 'Clean',
  regular: 'Regular',
  bad: 'Bad',
  worst: 'Worst',
  v1: 'v1',
  stay: 'Stay on the board',
  drop: 'Fall, not counted',
  count: 'Fall and count',
};

const ATTACK_PARTS = [
  'flat',
  'perCombo',
  'perHalfCombo',
] as const satisfies readonly (keyof AttackRule)[];
const ATTACK_PART_LABELS: Readonly<Record<keyof AttackRule, string>> = {
  flat: 'Rows',
  perCombo: '× combo',
  perHalfCombo: '× ⌊combo / 2⌋',
};

// What the number inputs hand on: NaN when empty, which the checks then refuse.
function numberOf(text: string): number {
  return text.trim() === '' ? Number.NaN : Number(text);
}

// One game setting. On a mode's tab it can follow the general value (`overridden` false), shown
// as text, or be set for the mode.
@Component({
  selector: 'app-setting-editor',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormButton],
  host: { '[class]': 'styles.root' },
  template: `
    <div [class]="styles.text">
      <span [id]="labelId()" [class]="styles.label">{{ field().label }}</span>
      @if (overridable() && !overridden()) {
        <span [class]="styles.hint">Same as general: {{ summary() }}</span>
      } @else if (error(); as error) {
        <span [class]="styles.error" role="alert">{{ error }}</span>
      }
    </div>
    <div [class]="styles.control">
      @if (overridable()) {
        <label [class]="styles.check">
          <input
            type="checkbox"
            [class]="styles.box"
            [checked]="overridden()"
            (change)="overrideChanged.emit(!overridden())"
          />
          Own value
        </label>
      }
      @if (!overridable() || overridden()) {
        @if (range(); as range) {
          @if (none(); as none) {
            <label [class]="styles.check">
              <input
                type="checkbox"
                [class]="styles.box"
                [checked]="value() === null"
                (change)="changed.emit(value() === null ? range.min : null)"
              />
              {{ none }}
            </label>
          }
          @if (value() !== null) {
            <input
              #number
              type="number"
              [class]="styles.number"
              [attr.aria-labelledby]="labelId()"
              [min]="range.min"
              [max]="range.max"
              [step]="range.step"
              [value]="value()"
              (input)="changed.emit(numberOf(number.value))"
            />
          }
        } @else if (options(); as options) {
          <select
            #choice
            [class]="styles.select"
            [attr.aria-labelledby]="labelId()"
            (change)="changed.emit(choice.value)"
          >
            @for (option of options; track option) {
              <option [value]="option" [selected]="option === value()">
                {{ choiceLabel(option) }}
              </option>
            }
          </select>
        } @else if (messiness(); as table) {
          <table [class]="styles.table" [attr.aria-labelledby]="labelId()">
            <thead>
              <tr>
                <th [class]="styles.cell" scope="col">Level</th>
                <th [class]="styles.cell" scope="col">Colors</th>
                <th [class]="styles.cell" scope="col">Pairs</th>
              </tr>
            </thead>
            <tbody>
              @for (level of levels; track level) {
                <tr>
                  <th [class]="styles.cell" scope="row">{{ choiceLabel(level) }}</th>
                  <td [class]="styles.cell">
                    <input
                      #colors
                      type="number"
                      [class]="styles.number"
                      [attr.aria-label]="choiceLabel(level) + ' colors'"
                      [min]="messinessLimits.colors.min"
                      [max]="messinessLimits.colors.max"
                      [value]="table[level].colors"
                      (input)="setLevel(table, level, 'colors', colors.value)"
                    />
                  </td>
                  <td [class]="styles.cell">
                    <input
                      #pairs
                      type="number"
                      [class]="styles.number"
                      [attr.aria-label]="choiceLabel(level) + ' pairs'"
                      [min]="messinessLimits.pairs.min"
                      [max]="messinessLimits.pairs.max"
                      [value]="table[level].pairs"
                      (input)="setLevel(table, level, 'pairs', pairs.value)"
                    />
                  </td>
                </tr>
              }
            </tbody>
          </table>
        } @else if (attack(); as table) {
          <div [class]="styles.attack">
            <table [class]="styles.table" [attr.aria-labelledby]="labelId()">
              <thead>
                <tr>
                  <th [class]="styles.cell" scope="col">Clear</th>
                  @for (part of attackParts; track part) {
                    <th [class]="styles.cell" scope="col">{{ attackPartLabels[part] }}</th>
                  }
                  <th [class]="styles.cell" scope="col">
                    <span [class]="styles.hidden">Remove</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                @for (
                  rule of table.byExtraBubbles;
                  track $index;
                  let index = $index, last = $last
                ) {
                  <tr>
                    <th [class]="styles.cell" scope="row">{{ extraLabel(index, last) }}</th>
                    @for (part of attackParts; track part) {
                      <td [class]="styles.cell">
                        <input
                          #rows
                          type="number"
                          [class]="styles.number"
                          [attr.aria-label]="extraLabel(index, last) + ' ' + attackPartLabels[part]"
                          [min]="attackLimits.rows.min"
                          [max]="attackLimits.rows.max"
                          [value]="rule[part]"
                          (input)="setRule(table, index, part, rows.value)"
                        />
                      </td>
                    }
                    <td [class]="styles.cell">
                      @if (table.byExtraBubbles.length > attackLimits.rules.min) {
                        <button
                          type="button"
                          appButton
                          tone="ghost"
                          size="sm"
                          (click)="removeRule(table, index)"
                        >
                          Remove
                        </button>
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
            <div [class]="styles.attackFooter">
              @if (table.byExtraBubbles.length < attackLimits.rules.max) {
                <button type="button" appButton tone="secondary" size="sm" (click)="addRule(table)">
                  Add a row
                </button>
              }
              <label [class]="styles.check">
                Perfect clear
                <input
                  #perfect
                  type="number"
                  [class]="styles.number"
                  [min]="attackLimits.perfectClear.min"
                  [max]="attackLimits.perfectClear.max"
                  [value]="table.perfectClear"
                  (input)="changed.emit({ ...table, perfectClear: numberOf(perfect.value) })"
                />
              </label>
            </div>
          </div>
        }
      }
    </div>
  `,
})
export class SettingEditor {
  readonly field = input.required<SettingField>();
  readonly value = input.required<unknown>();
  // On a mode's tab
  readonly overridable = input(false);
  readonly overridden = input(false);
  // The general value, shown while the mode follows it
  readonly general = input<unknown>(null);
  readonly changed = output<unknown>();
  readonly overrideChanged = output<boolean>();

  protected readonly labelId = computed(() => `setting-${this.field().key}`);
  protected readonly error = computed(() => settingError(this.field(), this.value()));
  protected readonly range = computed(() => {
    const field = this.field();
    if (field.kind === 'whole' || field.kind === 'wholeOrNone') {
      return { min: field.min, max: field.max, step: 1 };
    }
    return field.kind === 'decimal' ? { min: field.min, max: field.max, step: field.step } : null;
  });
  protected readonly none = computed(() => {
    const field = this.field();
    return field.kind === 'wholeOrNone' ? field.none : null;
  });
  protected readonly options = computed(() => {
    const field = this.field();
    return field.kind === 'choice' ? field.options : null;
  });
  protected readonly messiness = computed(() =>
    this.field().kind === 'messiness' ? (this.value() as MessinessTable) : null,
  );
  protected readonly attack = computed(() =>
    this.field().kind === 'attack' ? (this.value() as AttackTable) : null,
  );
  protected readonly summary = computed(() => {
    const field = this.field();
    const general = this.general();
    if (field.kind === 'messiness' || field.kind === 'attack') return 'the same table';
    if (general === null) return field.kind === 'wholeOrNone' ? field.none : '–';
    return typeof general === 'string' ? this.choiceLabel(general) : String(general);
  });

  protected readonly levels = MESSINESS;
  protected readonly messinessLimits = MESSINESS_LIMITS;
  protected readonly attackLimits = ATTACK_LIMITS;
  protected readonly attackParts = ATTACK_PARTS;
  protected readonly attackPartLabels = ATTACK_PART_LABELS;
  protected readonly numberOf = numberOf;

  protected readonly styles = {
    ...setting(),
    error: css({ textStyle: 'body.small', color: 'status.error' }),
    check: css({ display: 'flex', alignItems: 'center', gap: 'field', textStyle: 'body.small' }),
    box: css({ w: 'spinner', h: 'spinner', accentColor: 'accent.default', cursor: 'pointer' }),
    number: cx(inputRecipe(), css({ w: 'numberInput' })),
    select: cx(inputRecipe(), css({ w: 'auto' })),
    table: css({ borderCollapse: 'collapse' }),
    cell: css({ px: '4', py: '2', textStyle: 'body.small', textAlign: 'start' }),
    attack: css({ display: 'flex', flexDir: 'column', gap: 'field' }),
    attackFooter: css({ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'stack' }),
    hidden: css({ srOnly: true }),
  };

  protected choiceLabel(option: string): string {
    return CHOICE_LABELS[option] ?? option;
  }

  // The last row counts for every bigger clear too.
  protected extraLabel(index: number, last: boolean): string {
    return `+${index}${last ? ' or more' : ''}`;
  }

  protected setLevel(
    table: MessinessTable,
    level: Messiness,
    part: 'colors' | 'pairs',
    text: string,
  ): void {
    this.changed.emit({ ...table, [level]: { ...table[level], [part]: numberOf(text) } });
  }

  protected setRule(table: AttackTable, index: number, part: keyof AttackRule, text: string): void {
    const byExtraBubbles = table.byExtraBubbles.map((rule, at) =>
      at === index ? { ...rule, [part]: numberOf(text) } : rule,
    );
    this.changed.emit({ ...table, byExtraBubbles });
  }

  protected addRule(table: AttackTable): void {
    const last = table.byExtraBubbles.at(-1) ?? { flat: 0, perCombo: 0, perHalfCombo: 0 };
    this.changed.emit({ ...table, byExtraBubbles: [...table.byExtraBubbles, { ...last }] });
  }

  protected removeRule(table: AttackTable, index: number): void {
    const byExtraBubbles = table.byExtraBubbles.filter((_, at) => at !== index);
    this.changed.emit({ ...table, byExtraBubbles });
  }
}
