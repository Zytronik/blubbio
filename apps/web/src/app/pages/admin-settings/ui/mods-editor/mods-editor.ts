import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { DEFAULT_MODS, MESSINESS, MOD_IDS, type ModId, type ModTable } from '@blubbio/game';
import { LEVEL_LIMITS, MOD_LIMITS, MOD_NAMES, PREVIEW_LIMITS } from '@blubbio/shared';
import { css, cx } from 'styled-system/css';
import { input as inputRecipe } from 'styled-system/recipes';
import { choiceLabel, numberOf } from '../../choice-labels';

// What a mod sets besides its points
type Param =
  | { key: string; label: string; kind: 'number'; min: number; max: number }
  | { key: string; label: string; kind: 'messiness' };

const MESSINESS_PARAM: Param = { key: 'messiness', label: 'Messiness', kind: 'messiness' };

const PARAMS: Readonly<Record<ModId, readonly Param[]>> = {
  noLanding: [],
  noAimLine: [],
  messy: [MESSINESS_PARAM],
  easy: [MESSINESS_PARAM],
  rush: [
    { key: 'garbageDelay', label: 'Row delay (ms)', kind: 'number', ...LEVEL_LIMITS.garbageDelay },
  ],
  pressure: [
    { key: 'pushEvery', label: 'Every (ms)', kind: 'number', ...LEVEL_LIMITS.pushEvery },
    { key: 'pushRows', label: 'Rows', kind: 'number', ...LEVEL_LIMITS.pushRows },
  ],
  noHold: [],
  shortQueue: [{ key: 'previewSize', label: 'Preview', kind: 'number', ...PREVIEW_LIMITS }],
};

interface Row {
  id: ModId;
  name: string;
  // null: not offered
  mod: Readonly<Record<string, unknown>> | null;
  params: readonly Param[];
}

// The mods a variant offers players, each with its points multiplier and what it changes.
@Component({
  selector: 'app-mods-editor',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': 'styles.root' },
  template: `
    <table [class]="styles.table" [attr.aria-labelledby]="labelledBy()">
      <thead>
        <tr>
          <th [class]="styles.cell" scope="col">Mod</th>
          <th [class]="styles.cell" scope="col">Offered</th>
          <th [class]="styles.cell" scope="col">Points (%)</th>
          <th [class]="styles.cell" scope="col">What it sets</th>
        </tr>
      </thead>
      <tbody>
        @for (row of rows(); track row.id) {
          <tr>
            <th [class]="styles.cell" scope="row">{{ row.name }}</th>
            <td [class]="styles.cell">
              <input
                #offered
                type="checkbox"
                [class]="styles.box"
                [attr.aria-label]="row.name + ' offered'"
                [checked]="row.mod !== null"
                (change)="offer(row.id, offered.checked)"
              />
            </td>
            @if (row.mod; as mod) {
              <td [class]="styles.cell">
                <input
                  #points
                  type="number"
                  [class]="styles.number"
                  [attr.aria-label]="row.name + ' points (%)'"
                  [min]="multiplier.min"
                  [max]="multiplier.max"
                  [value]="mod['multiplier']"
                  (input)="set(row.id, 'multiplier', numberOf(points.value))"
                />
              </td>
              <td [class]="styles.cell">
                <div [class]="styles.params">
                  @for (param of row.params; track param.key) {
                    <label [class]="styles.param">
                      {{ param.label }}
                      @if (param.kind === 'number') {
                        <input
                          #amount
                          type="number"
                          [class]="styles.number"
                          [min]="param.min"
                          [max]="param.max"
                          [value]="mod[param.key]"
                          (input)="set(row.id, param.key, numberOf(amount.value))"
                        />
                      } @else {
                        <select
                          #choice
                          [class]="styles.select"
                          (change)="set(row.id, param.key, choice.value)"
                        >
                          @for (option of messiness; track option) {
                            <option [value]="option" [selected]="option === mod[param.key]">
                              {{ choiceLabel(option) }}
                            </option>
                          }
                        </select>
                      }
                    </label>
                  }
                </div>
              </td>
            } @else {
              <td [class]="styles.cell"></td>
              <td [class]="styles.cell"></td>
            }
          </tr>
        }
      </tbody>
    </table>
  `,
})
export class ModsEditor {
  readonly mods = input.required<ModTable>();
  readonly labelledBy = input.required<string>();
  readonly changed = output<ModTable>();

  protected readonly rows = computed((): Row[] =>
    MOD_IDS.map((id) => {
      const mod = this.mods()[id];
      return { id, name: MOD_NAMES[id], mod: mod && { ...mod }, params: PARAMS[id] };
    }),
  );
  protected readonly multiplier = MOD_LIMITS.multiplier;
  protected readonly messiness = MESSINESS;
  protected readonly numberOf = numberOf;
  protected readonly choiceLabel = choiceLabel;
  protected readonly styles = {
    root: css({ display: 'block', overflowX: 'auto', minW: '0' }),
    table: css({ borderCollapse: 'collapse' }),
    cell: css({ px: '4', py: '2', textStyle: 'body.small', textAlign: 'start' }),
    box: css({ w: 'spinner', h: 'spinner', accentColor: 'accent.default', cursor: 'pointer' }),
    number: cx(inputRecipe(), css({ w: 'numberInput' })),
    select: cx(inputRecipe(), css({ w: 'auto' })),
    params: css({ display: 'flex', flexWrap: 'wrap', gap: 'stack' }),
    param: css({ display: 'flex', alignItems: 'center', gap: 'field' }),
  };

  // Offered again with the values it starts with
  protected offer(id: ModId, offered: boolean): void {
    this.changed.emit({ ...this.mods(), [id]: offered ? DEFAULT_MODS[id] : null });
  }

  protected set(id: ModId, key: string, value: unknown): void {
    const mods = this.mods();
    this.changed.emit({ ...mods, [id]: { ...mods[id], [key]: value } });
  }
}
