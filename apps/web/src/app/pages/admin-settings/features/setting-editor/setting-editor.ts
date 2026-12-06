import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import {
  DEFAULT_RAINBOW,
  DEFAULT_SCORE,
  MESSINESS,
  type BurningSettings,
  type RainbowSettings,
  type Messiness,
  type MessinessTable,
  type ScoreTable,
} from '@blubbio/game';
import {
  ATTACK_LIMITS,
  BURNING_LIMITS,
  RAINBOW_LIMITS,
  HEAD_START_LIMITS,
  MESSINESS_LIMITS,
  SCORE_LIMITS,
  type SettingEntry,
  type SettingField,
  settingError,
} from '@blubbio/shared';
import { css, cx } from 'styled-system/css';
import { input as inputRecipe, setting } from 'styled-system/recipes';
import { FormButton } from '../../../../ui/form-button/form-button';
import { WikiHint } from '../../../../ui/wiki-hint/wiki-hint';
import { choiceLabel, numberOf } from '../../choice-labels';
import { LevelsEditor } from '../levels-editor/levels-editor';
import { ModsEditor } from '../../ui/mods-editor/mods-editor';
import { RulesEditor } from '../rules-editor/rules-editor';

// The points a score table gives besides its rules
type ScoreExtra = 'perBubble' | 'perDropped' | 'bounceClear';

const SCORE_EXTRAS: readonly { key: ScoreExtra; label: string }[] = [
  { key: 'perBubble', label: 'Per bubble cleared' },
  { key: 'perDropped', label: 'Per bubble dropped' },
  { key: 'bounceClear', label: 'Clear off a wall' },
];

type RainbowNumber = 'full' | 'perMiss' | 'fromRainbow' | 'start' | 'carried';
type RainbowList = 'byExtraBubbles' | 'byCombo';

const RAINBOW_NUMBERS: readonly { key: RainbowNumber; label: string }[] = [
  { key: 'full', label: 'Full at (tenths)' },
  { key: 'perMiss', label: 'Per miss' },
  { key: 'fromRainbow', label: 'From a rainbow clear (%)' },
  { key: 'start', label: 'At the start' },
  { key: 'carried', label: 'Carried to the next round (%)' },
];

const RAINBOW_LISTS: readonly { key: RainbowList; label: string }[] = [
  { key: 'byExtraBubbles', label: 'By clear size (3, 4, …)' },
  { key: 'byCombo', label: 'By combo (0, 1, …)' },
];

const BURNING_PARTS: readonly { key: keyof BurningSettings; label: string }[] = [
  { key: 'perBag', label: 'Per bag (0: off)' },
  { key: 'everyBags', label: 'Every how many bags' },
  { key: 'multiplier', label: 'Clear off a wall (%)' },
];

// One game setting of a mode, with its own check.
@Component({
  selector: 'app-setting-editor',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LevelsEditor, RulesEditor, ModsEditor, FormButton, WikiHint],
  host: { '[class]': 'styles.root' },
  template: `
    <div [class]="styles.text">
      <span [class]="styles.labelRow">
        <span [id]="labelId()" [class]="styles.label">{{ field().label }}</span>
        <app-wiki-hint [setting]="field().key" />
      </span>
      @if (error(); as error) {
        <span [class]="styles.error" role="alert">{{ error }}</span>
      }
    </div>
    <div [class]="styles.control">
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
      } @else if (field().kind === 'onOff') {
        <label [class]="styles.check">
          <input
            #onOff
            type="checkbox"
            [class]="styles.box"
            [attr.aria-labelledby]="labelId()"
            [checked]="value() === true"
            (change)="changed.emit(onOff.checked)"
          />
          On
        </label>
      } @else if (levels(); as levels) {
        <app-levels-editor
          [levels]="levels"
          [labelledBy]="labelId()"
          (changed)="changed.emit($event)"
        />
      } @else if (starts(); as starts) {
        <div [class]="styles.starts" role="group" [attr.aria-labelledby]="labelId()">
          @for (start of starts; track $index) {
            <span [class]="styles.check">
              <input
                #at
                type="number"
                [class]="styles.number"
                [attr.aria-label]="'Head start ' + ($index + 1)"
                [min]="startLimits.at.min"
                [max]="startLimits.at.max"
                step="1000"
                [value]="start"
                (input)="setStart(starts, $index, at.value)"
              />
              <button
                type="button"
                appButton
                size="sm"
                tone="ghost"
                (click)="removeStart(starts, $index)"
              >
                Remove
              </button>
            </span>
          } @empty {
            <span [class]="styles.check">None: every run starts at 0</span>
          }
          @if (starts.length < startLimits.starts.max) {
            <div>
              <button type="button" appButton size="sm" tone="secondary" (click)="addStart(starts)">
                Add a head start
              </button>
            </div>
          }
        </div>
      } @else if (field().kind === 'rainbow') {
        <div [class]="styles.starts" role="group" [attr.aria-labelledby]="labelId()">
          <label [class]="styles.check">
            <input
              #on
              type="checkbox"
              [class]="styles.box"
              [checked]="value() !== null"
              (change)="changed.emit(on.checked ? defaultRainbow : null)"
            />
            On
          </label>
          @if (rainbow(); as rainbow) {
            <div [class]="styles.extras">
              @for (part of rainbowNumbers; track part.key) {
                <label [class]="styles.check">
                  {{ part.label }}
                  <input
                    #amount
                    type="number"
                    [class]="styles.number"
                    min="0"
                    [value]="rainbow[part.key]"
                    (input)="setRainbow(rainbow, part.key, amount.value)"
                  />
                </label>
              }
            </div>
            @for (list of rainbowLists; track list.key) {
              <div [class]="styles.extras" role="group" [attr.aria-label]="list.label">
                <span [class]="styles.check">{{ list.label }}</span>
                @for (entry of rainbow[list.key]; track $index) {
                  <input
                    #fill
                    type="number"
                    [class]="styles.number"
                    [attr.aria-label]="list.label + ' ' + ($index + 1)"
                    min="0"
                    [value]="entry"
                    (input)="setRainbowEntry(rainbow, list.key, $index, fill.value)"
                  />
                }
                @if (rainbow[list.key].length < rainbowLimits.entries.max) {
                  <button
                    type="button"
                    appButton
                    size="sm"
                    tone="secondary"
                    (click)="addRainbowEntry(rainbow, list.key)"
                  >
                    Add
                  </button>
                }
                @if (rainbow[list.key].length > rainbowLimits.entries.min) {
                  <button
                    type="button"
                    appButton
                    size="sm"
                    tone="ghost"
                    (click)="removeRainbowEntry(rainbow, list.key)"
                  >
                    Remove the last
                  </button>
                }
              </div>
            }
          }
        </div>
      } @else if (burning(); as burning) {
        <div [class]="styles.extras" role="group" [attr.aria-labelledby]="labelId()">
          @for (part of burningParts; track part.key) {
            <label [class]="styles.check">
              {{ part.label }}
              <input
                #amount
                type="number"
                [class]="styles.number"
                [min]="burningLimits[part.key].min"
                [max]="burningLimits[part.key].max"
                [value]="burning[part.key]"
                (input)="setBurning(burning, part.key, amount.value)"
              />
            </label>
          }
        </div>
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
            @for (level of messinessLevels; track level) {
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
        <app-rules-editor
          [table]="table"
          unit="Rows"
          [values]="attackLimits.rows"
          [perfectClear]="attackLimits.perfectClear"
          [labelledBy]="labelId()"
          (changed)="changed.emit($event)"
        />
      } @else if (score(); as table) {
        <div [class]="styles.score">
          <app-rules-editor
            [table]="table"
            unit="Points"
            [values]="points"
            [perfectClear]="points"
            [labelledBy]="labelId()"
            (changed)="changed.emit($event)"
          />
          <div [class]="styles.extras">
            @for (extra of scoreExtras; track extra.key) {
              <label [class]="styles.check">
                {{ extra.label }}
                <input
                  #amount
                  type="number"
                  [class]="styles.number"
                  [min]="points.min"
                  [max]="points.max"
                  [value]="table[extra.key]"
                  (input)="setScore(table, extra.key, amount.value)"
                />
              </label>
            }
          </div>
        </div>
      } @else if (mods(); as mods) {
        <app-mods-editor [mods]="mods" [labelledBy]="labelId()" (changed)="changed.emit($event)" />
      }
    </div>
  `,
})
export class SettingEditor {
  readonly field = input.required<SettingField>();
  readonly entry = input.required<SettingEntry>();
  readonly changed = output<unknown>();

  protected readonly value = computed(() => this.entry().value);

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
  protected readonly messiness = computed(() => {
    const entry = this.entry();
    return entry.kind === 'messiness' ? entry.value : null;
  });
  protected readonly attack = computed(() => {
    const entry = this.entry();
    return entry.kind === 'attack' ? entry.value : null;
  });
  protected readonly levels = computed(() => {
    const entry = this.entry();
    return entry.kind === 'levels' ? entry.value : null;
  });
  // Points can't be off in a mode that shows them: no table edits from the default one.
  protected readonly score = computed(() => {
    const entry = this.entry();
    return entry.kind === 'score' ? (entry.value ?? DEFAULT_SCORE) : null;
  });
  protected readonly mods = computed(() => {
    const entry = this.entry();
    return entry.kind === 'mods' ? entry.value : null;
  });
  protected readonly starts = computed(() => {
    const entry = this.entry();
    return entry.kind === 'startList' ? entry.value : null;
  });
  protected readonly burning = computed(() => {
    const entry = this.entry();
    return entry.kind === 'burning' ? entry.value : null;
  });
  protected readonly messinessLevels = MESSINESS;
  protected readonly messinessLimits = MESSINESS_LIMITS;
  protected readonly attackLimits = ATTACK_LIMITS;
  protected readonly points = SCORE_LIMITS.points;
  protected readonly startLimits = HEAD_START_LIMITS;
  protected readonly burningLimits = BURNING_LIMITS;
  protected readonly rainbow = computed(() => {
    const entry = this.entry();
    return entry.kind === 'rainbow' ? entry.value : null;
  });
  protected readonly rainbowNumbers = RAINBOW_NUMBERS;
  protected readonly rainbowLists = RAINBOW_LISTS;
  protected readonly rainbowLimits = RAINBOW_LIMITS;
  protected readonly defaultRainbow = DEFAULT_RAINBOW;
  protected readonly burningParts = BURNING_PARTS;
  protected readonly scoreExtras = SCORE_EXTRAS;
  protected readonly numberOf = numberOf;
  protected readonly choiceLabel = choiceLabel;

  protected readonly styles = {
    ...setting(),
    labelRow: css({ display: 'flex', alignItems: 'center', gap: 'field' }),
    error: css({ textStyle: 'body.small', color: 'status.error' }),
    check: css({ display: 'flex', alignItems: 'center', gap: 'field', textStyle: 'body.small' }),
    box: css({ w: 'spinner', h: 'spinner', accentColor: 'accent.default', cursor: 'pointer' }),
    number: cx(inputRecipe(), css({ w: 'numberInput' })),
    select: cx(inputRecipe(), css({ w: 'auto' })),
    table: css({ borderCollapse: 'collapse' }),
    cell: css({ px: '4', py: '2', textStyle: 'body.small', textAlign: 'start' }),
    score: css({ display: 'flex', flexDir: 'column', gap: 'field' }),
    extras: css({ display: 'flex', flexWrap: 'wrap', gap: 'stack' }),
    starts: css({ display: 'flex', flexDir: 'column', gap: 'field' }),
  };

  protected setStart(starts: readonly number[], index: number, text: string): void {
    this.changed.emit(starts.map((start, at) => (at === index ? numberOf(text) : start)));
  }

  protected removeStart(starts: readonly number[], index: number): void {
    this.changed.emit(starts.filter((_, at) => at !== index));
  }

  // A minute after the last, as a first guess
  protected addStart(starts: readonly number[]): void {
    this.changed.emit([...starts, (starts.at(-1) ?? 0) + 60_000]);
  }

  protected setScore(table: ScoreTable, key: ScoreExtra, text: string): void {
    this.changed.emit({ ...table, [key]: numberOf(text) });
  }

  protected setRainbow(rainbow: RainbowSettings, key: RainbowNumber, text: string): void {
    this.changed.emit({ ...rainbow, [key]: numberOf(text) });
  }

  protected setRainbowEntry(
    rainbow: RainbowSettings,
    key: RainbowList,
    index: number,
    text: string,
  ): void {
    const list = rainbow[key].map((entry, at) => (at === index ? numberOf(text) : entry));
    this.changed.emit({ ...rainbow, [key]: list });
  }

  // Repeats the last, as a first guess
  protected addRainbowEntry(rainbow: RainbowSettings, key: RainbowList): void {
    this.changed.emit({ ...rainbow, [key]: [...rainbow[key], rainbow[key].at(-1) ?? 0] });
  }

  protected removeRainbowEntry(rainbow: RainbowSettings, key: RainbowList): void {
    this.changed.emit({ ...rainbow, [key]: rainbow[key].slice(0, -1) });
  }

  protected setBurning(burning: BurningSettings, key: keyof BurningSettings, text: string): void {
    this.changed.emit({ ...burning, [key]: numberOf(text) });
  }

  protected setLevel(
    table: MessinessTable,
    level: Messiness,
    part: 'colors' | 'pairs',
    text: string,
  ): void {
    this.changed.emit({ ...table, [level]: { ...table[level], [part]: numberOf(text) } });
  }
}
