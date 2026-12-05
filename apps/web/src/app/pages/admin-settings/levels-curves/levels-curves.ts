import { ChangeDetectionStrategy, Component, computed, model, output } from '@angular/core';
import { type Level, MESSINESS } from '@blubbio/game';
import {
  CURVE_SHAPES,
  type Curve,
  type CurvePart,
  type CurveShape,
  type LevelCurves,
  type MessinessStep,
  levelCurvesError,
  levelsFromCurves,
} from '@blubbio/shared';
import { css, cx } from 'styled-system/css';
import { input as inputRecipe } from 'styled-system/recipes';
import { FormButton } from '../../../components/form-button/form-button';
import { choiceLabel, numberOf } from '../choice-labels';

type CurveNumber = 'from' | 'to' | 'start' | 'end';

const LEVERS: readonly { part: CurvePart; label: string }[] = [
  { part: 'garbageDelay', label: 'Garbage delay (ms)' },
  { part: 'pushEvery', label: 'Push every (ms)' },
  { part: 'pushRows', label: 'Rows pushed' },
  { part: 'aimLine', label: 'Aim line (%)' },
  { part: 'landing', label: 'Landing bubble (%)' },
  { part: 'scoreMultiplier', label: 'Points (%)' },
];

const NUMBERS: readonly { key: CurveNumber; label: string }[] = [
  { key: 'from', label: 'From' },
  { key: 'to', label: 'To' },
  { key: 'start', label: 'Start' },
  { key: 'end', label: 'End' },
];

const SHAPE_LABELS: Readonly<Record<CurveShape, string>> = {
  linear: 'Linear',
  slowStart: 'Slow start',
  fastStart: 'Fast start',
  geometric: 'Geometric',
};

// A push timer to start from when it's turned on
const PUSHING: Curve = { from: 8000, to: 1000, start: 0, end: 0, shape: 'geometric' };

// Writes a level table from a curve per lever. The curves aren't stored: Generate hands the
// levels to the draft, where the usual checks and Save apply.
@Component({
  selector: 'app-levels-curves',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormButton],
  host: { '[class]': 'styles.root' },
  template: `
    <p [class]="styles.muted">
      Each lever holds From until Start, follows its shape to To at End, then keeps it. A level
      starts every step up to the last; levels equal to the one before merge.
    </p>
    <div [class]="styles.row">
      <label [class]="styles.field">
        A level every (ms or bubbles)
        <input
          #every
          type="number"
          [class]="styles.number"
          min="1"
          [value]="curves().every"
          (input)="update({ every: numberOf(every.value) })"
        />
      </label>
      <label [class]="styles.field">
        Last level at
        <input
          #until
          type="number"
          [class]="styles.number"
          min="0"
          [value]="curves().until"
          (input)="update({ until: numberOf(until.value) })"
        />
      </label>
    </div>
    <div [class]="styles.scroll">
      <table [class]="styles.table" aria-label="Curves">
        <thead>
          <tr>
            <th [class]="styles.cell" scope="col">Lever</th>
            @for (number of numbers; track number.key) {
              <th [class]="styles.cell" scope="col">{{ number.label }}</th>
            }
            <th [class]="styles.cell" scope="col">Shape</th>
          </tr>
        </thead>
        <tbody>
          @for (lever of levers; track lever.part) {
            @let curve = curves().curves[lever.part];
            <tr>
              <th [class]="styles.cell" scope="row">
                @if (lever.part === 'pushEvery') {
                  <label [class]="styles.check">
                    <input
                      #pushing
                      type="checkbox"
                      [class]="styles.box"
                      [checked]="curve !== null"
                      (change)="setPushing(pushing.checked)"
                    />
                    {{ lever.label }}
                  </label>
                } @else {
                  {{ lever.label }}
                }
              </th>
              @if (curve) {
                @for (number of numbers; track number.key) {
                  <td [class]="styles.cell">
                    <input
                      #value
                      type="number"
                      [class]="styles.number"
                      [attr.aria-label]="lever.label + ' ' + number.label"
                      [value]="curve[number.key]"
                      (input)="setNumber(lever.part, curve, number.key, value.value)"
                    />
                  </td>
                }
                <td [class]="styles.cell">
                  <select
                    #shape
                    [class]="styles.select"
                    [attr.aria-label]="lever.label + ' shape'"
                    (change)="setShape(lever.part, curve, shape)"
                  >
                    @for (option of shapes; track option) {
                      <option [value]="option" [selected]="option === curve.shape">
                        {{ shapeLabels[option] }}
                      </option>
                    }
                  </select>
                </td>
              } @else {
                <td [class]="styles.cell" colspan="5">No rows pushed</td>
              }
            </tr>
          }
        </tbody>
      </table>
    </div>
    <div [class]="styles.steps" role="group" aria-label="Messiness">
      <span [class]="styles.label">Messiness from</span>
      @for (step of curves().messiness; track $index; let index = $index, first = $first) {
        <span [class]="styles.check">
          <input
            #from
            type="number"
            [class]="styles.number"
            [attr.aria-label]="'Messiness ' + (index + 1) + ' from'"
            min="0"
            [readOnly]="first"
            [value]="step.from"
            (input)="setStep(index, { from: numberOf(from.value) })"
          />
          <select
            #messiness
            [class]="styles.select"
            [attr.aria-label]="'Messiness ' + (index + 1)"
            (change)="setStepMessiness(index, messiness)"
          >
            @for (option of messinessOptions; track option) {
              <option [value]="option" [selected]="option === step.messiness">
                {{ choiceLabel(option) }}
              </option>
            }
          </select>
          @if (!first) {
            <button type="button" appButton tone="ghost" size="sm" (click)="removeStep(index)">
              Remove
            </button>
          }
        </span>
      }
      <div>
        <button type="button" appButton tone="secondary" size="sm" (click)="addStep()">
          Add a messiness
        </button>
      </div>
    </div>
    @if (error(); as error) {
      <p [class]="styles.error" role="alert">{{ error }}</p>
    }
    <div [class]="styles.row">
      <button type="button" appButton size="sm" [disabled]="error() !== null" (click)="generate()">
        {{ generateLabel() }}
      </button>
      <button type="button" appButton tone="ghost" size="sm" (click)="closed.emit()">Close</button>
    </div>
  `,
})
export class LevelsCurves {
  readonly curves = model.required<LevelCurves>();
  readonly generated = output<Level[]>();
  readonly closed = output();

  protected readonly error = computed(() => levelCurvesError(this.curves()));
  protected readonly generateLabel = computed(() => {
    if (this.error() !== null) return 'Generate levels';
    const count = levelsFromCurves(this.curves()).length;
    return count === 1 ? 'Generate 1 level' : `Generate ${count} levels`;
  });
  protected readonly levers = LEVERS;
  protected readonly numbers = NUMBERS;
  protected readonly shapes = CURVE_SHAPES;
  protected readonly shapeLabels = SHAPE_LABELS;
  protected readonly messinessOptions = MESSINESS;
  protected readonly choiceLabel = choiceLabel;
  protected readonly numberOf = numberOf;

  protected readonly styles = {
    root: css({
      display: 'flex',
      flexDir: 'column',
      gap: 'stack',
      p: 'stack',
      borderWidth: 'thin',
      borderStyle: 'solid',
      borderColor: 'border.subtle',
      rounded: 'md',
    }),
    muted: css({ textStyle: 'body.small', layerStyle: 'muted' }),
    row: css({ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'stack' }),
    field: css({ display: 'flex', alignItems: 'center', gap: 'field', textStyle: 'body.small' }),
    label: css({ textStyle: 'body.small' }),
    scroll: css({ overflowX: 'auto' }),
    table: css({ borderCollapse: 'collapse' }),
    cell: css({ px: '4', py: '2', textStyle: 'body.small', textAlign: 'start' }),
    check: css({ display: 'flex', alignItems: 'center', gap: 'field', textStyle: 'body.small' }),
    box: css({ w: 'spinner', h: 'spinner', accentColor: 'accent.default', cursor: 'pointer' }),
    number: cx(inputRecipe(), css({ w: 'numberInput' })),
    select: cx(inputRecipe(), css({ w: 'auto' })),
    steps: css({ display: 'flex', flexDir: 'column', gap: 'field' }),
    error: css({ textStyle: 'body.small', color: 'status.error' }),
  };

  protected update(change: Partial<LevelCurves>): void {
    this.curves.update((curves) => ({ ...curves, ...change }));
  }

  private setCurve(part: CurvePart, curve: Curve | null): void {
    this.update({ curves: { ...this.curves().curves, [part]: curve } });
  }

  protected setNumber(part: CurvePart, curve: Curve, key: CurveNumber, text: string): void {
    this.setCurve(part, { ...curve, [key]: numberOf(text) });
  }

  protected setShape(part: CurvePart, curve: Curve, select: HTMLSelectElement): void {
    const shape = CURVE_SHAPES[select.selectedIndex];
    if (shape) this.setCurve(part, { ...curve, shape });
  }

  protected setPushing(on: boolean): void {
    this.setCurve('pushEvery', on ? { ...PUSHING, end: this.curves().until } : null);
  }

  protected setStep(index: number, change: Partial<MessinessStep>): void {
    this.update({
      messiness: this.curves().messiness.map((step, at) =>
        at === index ? { ...step, ...change } : step,
      ),
    });
  }

  protected setStepMessiness(index: number, select: HTMLSelectElement): void {
    const messiness = MESSINESS[select.selectedIndex];
    if (messiness) this.setStep(index, { messiness });
  }

  // A step after the last, as a first guess
  protected addStep(): void {
    const steps = this.curves().messiness;
    const last = steps.at(-1);
    const from = last ? last.from + this.curves().every : 0;
    this.update({ messiness: [...steps, { from, messiness: last?.messiness ?? 'regular' }] });
  }

  protected removeStep(index: number): void {
    this.update({ messiness: this.curves().messiness.filter((_, at) => at !== index) });
  }

  protected generate(): void {
    this.generated.emit(levelsFromCurves(this.curves()));
  }
}
