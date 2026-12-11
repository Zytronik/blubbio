import { JsonPipe } from '@angular/common';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { type Cell, type EditKind, type GameEdit, RAINBOW } from '@blubbio/game';
import { css } from 'styled-system/css';
import { MenuSound } from '../../../../core/audio/menu-sound';
import type { DevtoolsBoard } from '../../../../core/devtools/devtools-link';
import { formatGameTime } from '../../../../core/game/format-time';
import { FieldControl, FormField } from '../../../../ui/form-field/form-field';
import { FormButton } from '../../../../ui/form-button/form-button';
import { BubbleRow, type RowBubble } from '../../ui/bubble-row/bubble-row';

type Meter = 'rainbow' | 'combo' | 'level';

interface NextSlot extends RowBubble {
  edit(color: Cell): GameEdit | null;
}

@Component({
  selector: 'app-board-inspector',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    BubbleRow,
    FormButton,
    FormField,
    FieldControl,
    MenuSound,
    JsonPipe,
    ReactiveFormsModule,
  ],
  template: `
    <section [class]="styles.card" [attr.aria-label]="board().player">
      <header [class]="styles.header">
        <h2 [class]="styles.name">{{ board().player }}</h2>
        <dl [class]="styles.facts">
          @for (fact of facts(); track fact.label) {
            <div [class]="styles.fact">
              <dt [class]="styles.label">{{ fact.label }}</dt>
              <dd>{{ fact.value }}</dd>
            </div>
          }
        </dl>
      </header>

      <div [class]="styles.columns">
        <div [class]="styles.board" role="group" aria-label="Board">
          @for (cells of state().board.rows; track $index; let row = $index) {
            <app-bubble-row
              [label]="'Row ' + (row + 1)"
              [bubbles]="rowBubbles(cells)"
              [colors]="colors()"
              [offset]="smallRow(row)"
              [disabled]="locked()"
              (picked)="paint(row, $event)"
            />
          }
        </div>

        <div [class]="styles.tools">
          <section [class]="styles.tool">
            <h3 [class]="styles.label">Brush · click or drag on the board</h3>
            <app-bubble-row
              label="Brush"
              [bubbles]="brushes()"
              [colors]="colors()"
              [disabled]="locked()"
              (picked)="brush.set(brushCells()[$event] ?? null)"
            />
          </section>

          <section [class]="styles.tool">
            <h3 [class]="styles.label">Current, held and next</h3>
            <app-bubble-row
              label="Current, held and next bubbles"
              [bubbles]="nextBubbles()"
              [colors]="colors()"
              [disabled]="locked()"
              (picked)="paintNext($event)"
            />
          </section>

          <section [class]="styles.tool">
            <h3 [class]="styles.label">Garbage</h3>
            <p [class]="styles.muted">{{ garbageText() }}</p>
            <div [class]="styles.actions">
              <button
                type="button"
                appButton
                size="sm"
                tone="secondary"
                [disabled]="locked()"
                [pending]="pending() === 'garbage'"
                (click)="send({ kind: 'garbage', rows: 1 })"
              >
                +1 row
              </button>
              <button
                type="button"
                appButton
                size="sm"
                tone="secondary"
                [disabled]="locked()"
                [pending]="pending() === 'garbage'"
                (click)="send({ kind: 'garbage', rows: 5 })"
              >
                +5 rows
              </button>
              <button
                type="button"
                appButton
                size="sm"
                tone="secondary"
                [disabled]="locked() || state().incoming.length === 0"
                [pending]="pending() === 'clearGarbage'"
                (click)="send({ kind: 'clearGarbage' })"
              >
                Clear
              </button>
            </div>
          </section>

          <section [class]="styles.tool">
            <h3 [class]="styles.label">Meters</h3>
            <div [class]="styles.meters">
              @for (meter of meters(); track meter.id) {
                <form [class]="styles.meter" (submit)="setMeter(meter.id, $event)">
                  <app-form-field [label]="meter.label" [hint]="meter.hint">
                    <input
                      appFieldControl
                      type="number"
                      [formControl]="values[meter.id]"
                      [min]="meter.min"
                      [max]="meter.max"
                      [placeholder]="meter.value"
                    />
                  </app-form-field>
                  <button
                    type="submit"
                    appButton
                    size="sm"
                    tone="secondary"
                    [disabled]="locked()"
                    [pending]="pending() === meter.id"
                  >
                    Set
                  </button>
                </form>
              }
            </div>
          </section>
        </div>
      </div>

      <details [class]="styles.raw">
        <summary appMenuSound [class]="styles.label">Raw state</summary>
        <pre [class]="styles.code">{{ raw() | json }}</pre>
      </details>
    </section>
  `,
})
export class BoardInspector {
  readonly board = input.required<DevtoolsBoard>();
  readonly colors = input.required<readonly string[]>();
  readonly disabled = input(false);
  readonly pending = input<EditKind | null>(null);
  readonly edit = output<GameEdit>();

  protected readonly brush = signal<Cell>(0);
  protected readonly values: Record<Meter, FormControl<number | null>> = {
    rainbow: new FormControl<number | null>(null),
    combo: new FormControl<number | null>(null),
    level: new FormControl<number | null>(null),
  };
  protected readonly state = computed(() => this.board().state);
  protected readonly locked = computed(() => this.disabled() || this.state().status !== 'playing');

  protected readonly brushCells = computed((): Cell[] => [
    ...Array.from({ length: this.state().settings.rules.colors }, (_, color) => color),
    RAINBOW,
    null,
  ]);

  protected readonly brushes = computed((): RowBubble[] =>
    this.brushCells().map((cell) => ({
      label: labelOf(cell),
      cell,
      selected: cell === this.brush(),
    })),
  );

  protected readonly nextSlots = computed((): NextSlot[] => {
    const { current, hold, queue, settings } = this.state();
    return [
      {
        label: `Current: ${labelOf(current.color)}`,
        cell: current.color,
        edit: (color) => (color === null ? null : { kind: 'current', color }),
      },
      {
        label: `Held: ${labelOf(hold?.color ?? null)}`,
        cell: hold?.color ?? null,
        edit: (color) => ({ kind: 'hold', color }),
      },
      ...queue.slice(0, settings.previewSize).map((bubble, index): NextSlot => ({
        label: `Next ${index + 1}: ${labelOf(bubble.color)}`,
        cell: bubble.color,
        edit: (color) =>
          color === null || color === RAINBOW ? null : { kind: 'queue', index, color },
      })),
    ];
  });

  protected readonly nextBubbles = computed((): RowBubble[] =>
    this.nextSlots().map(({ label, cell, edit }) => ({
      label,
      cell,
      disabled: edit(this.brush()) === null,
    })),
  );

  protected readonly facts = computed(() => {
    const state = this.state();
    return [
      { label: 'Status', value: state.status },
      { label: 'Time', value: formatGameTime(state.endedAt ?? state.t) },
      { label: 'Score', value: String(state.stats.score) },
      { label: 'Shots', value: String(state.stats.shots) },
      { label: 'Cleared', value: String(state.stats.cleared + state.stats.dropped) },
    ];
  });

  protected readonly meters = computed(() => {
    const { settings, rainbow, combo, level } = this.state();
    const full = settings.rainbow?.full ?? 0;
    return [
      {
        id: 'rainbow' as const,
        label: 'Rainbow',
        hint: settings.rainbow ? `Now ${rainbow} of ${full} tenths` : 'Off in this mode',
        value: rainbow,
        min: 0,
        max: full,
      },
      { id: 'combo' as const, label: 'Combo', hint: `Now ${combo}`, value: combo, min: 0, max: 99 },
      {
        id: 'level' as const,
        label: 'Level',
        hint: `Now ${level + 1} of ${settings.levels.length}`,
        value: level + 1,
        min: 1,
        max: settings.levels.length,
      },
    ];
  });

  protected readonly garbageText = computed(() => {
    const { incoming } = this.state();
    const next = incoming[0];
    return next
      ? `${incoming.length} garbage rows coming, the next at ${formatGameTime(next.landsAt)}`
      : 'No garbage coming';
  });

  protected readonly raw = computed(() => ({ ...this.state(), settings: undefined }));

  protected readonly styles = {
    card: css({
      display: 'flex',
      flexDir: 'column',
      gap: 'stack',
      p: 'gutter',
      bg: 'bg.surface',
      borderWidth: 'thin',
      borderStyle: 'solid',
      borderColor: 'border.subtle',
      rounded: 'md',
      minW: '0',
    }),
    header: css({ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', gap: 'stack' }),
    name: css({ textStyle: 'heading.sub' }),
    facts: css({ display: 'flex', flexWrap: 'wrap', gap: 'stack' }),
    fact: css({ display: 'flex', gap: 'field', alignItems: 'baseline' }),
    label: css({ textStyle: 'body.small', layerStyle: 'muted' }),
    muted: css({ textStyle: 'body.small', layerStyle: 'muted' }),
    columns: css({ display: 'flex', flexWrap: 'wrap', gap: 'section', alignItems: 'flex-start' }),
    board: css({
      display: 'flex',
      flexDir: 'column',
      gap: '2',
      p: 'field',
      bg: 'bg.canvas',
      rounded: 'md',
    }),
    tools: css({ display: 'flex', flexDir: 'column', gap: 'stack', flex: '1', minW: 'slider' }),
    tool: css({ display: 'flex', flexDir: 'column', gap: 'field' }),
    actions: css({ display: 'flex', flexWrap: 'wrap', gap: 'field' }),
    meters: css({
      display: 'grid',
      gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
      gap: 'field',
    }),
    meter: css({ display: 'flex', flexDir: 'column', alignItems: 'stretch', gap: 'field' }),
    raw: css({ display: 'flex', flexDir: 'column', gap: 'field' }),
    code: css({ textStyle: 'body.small', overflow: 'auto', maxH: 'panel' }),
  };

  protected smallRow(row: number): boolean {
    return this.state().board.topRowSmall !== (row % 2 === 1);
  }

  protected rowBubbles(cells: readonly Cell[]): RowBubble[] {
    return cells.map((cell, col) => ({ label: `Column ${col + 1}: ${labelOf(cell)}`, cell }));
  }

  protected paint(row: number, col: number): void {
    const color = this.brush();
    const unchanged = this.state().board.rows[row]?.[col] === color;
    if (color !== RAINBOW && !unchanged) this.send({ kind: 'cell', row, col, color });
  }

  protected paintNext(index: number): void {
    const edit = this.nextSlots()[index]?.edit(this.brush());
    if (edit) this.send(edit);
  }

  protected setMeter(meter: Meter, event: SubmitEvent): void {
    event.preventDefault();
    const value = this.values[meter].value;
    if (value === null || !Number.isInteger(value)) return;
    this.send({ kind: meter, value: meter === 'level' ? value - 1 : value });
    this.values[meter].reset();
  }

  protected send(edit: GameEdit): void {
    if (!this.locked()) this.edit.emit(edit);
  }
}

function labelOf(cell: Cell): string {
  if (cell === null) return 'empty';
  return cell === RAINBOW ? 'rainbow' : `color ${cell + 1}`;
}
