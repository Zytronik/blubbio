import { JsonPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import {
  type Cell,
  type EditKind,
  type GameEdit,
  MAX_EDIT_VALUE,
  RAINBOW,
  editFits,
} from '@blubbio/game';
import { countCleared } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { MenuSound } from '../../../../core/audio/menu-sound';
import type { DevtoolsBoard } from '../../../../core/devtools/devtools-link';
import { formatGameTime } from '../../../../core/game/format-time';
import { BubbleRow, type RowBubble } from '../../ui/bubble-row/bubble-row';
import { GarbageControls } from '../garbage-controls/garbage-controls';
import { MeterForm } from '../meter-form/meter-form';

interface MeterDefinition {
  id: EditKind;
  label: string;
  hint: string;
  current: number;
  min: number;
  max: number;
  edit(value: number): GameEdit;
}

interface NextSlot extends RowBubble {
  edit(color: Cell): GameEdit | null;
}

@Component({
  selector: 'app-board-inspector',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BubbleRow, GarbageControls, MeterForm, MenuSound, JsonPipe],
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
          @for (bubbles of boardRows(); track $index; let row = $index) {
            <app-bubble-row
              [label]="'Row ' + (row + 1)"
              [bubbles]="bubbles"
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
            <app-garbage-controls
              [incoming]="state().incoming"
              [disabled]="locked()"
              [pending]="pending()"
              (edit)="send($event)"
            />
          </section>

          <section [class]="styles.tool">
            <h3 [class]="styles.label">Meters</h3>
            <div [class]="styles.meters">
              @for (meter of meters(); track meter.id) {
                <app-meter-form
                  [label]="meter.label"
                  [hint]="meter.hint"
                  [current]="meter.current"
                  [min]="meter.min"
                  [max]="meter.max"
                  [disabled]="locked()"
                  [pending]="pending() === meter.id"
                  (set)="send(meter.edit($event))"
                />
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

  protected readonly boardRows = computed((): RowBubble[][] => {
    const state = this.state();
    const color = this.brush();
    return state.board.rows.map((cells, row) =>
      cells.map((cell, col) => ({
        label: `Column ${col + 1}: ${labelOf(cell)}`,
        cell,
        disabled: !editFits(state, { kind: 'cell', row, col, color }),
      })),
    );
  });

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
        edit: (color) => (color === null ? null : { kind: 'queue', index, color }),
      })),
    ];
  });

  protected readonly nextBubbles = computed((): RowBubble[] =>
    this.nextSlots().map(({ label, cell, edit }) => {
      const wanted = edit(this.brush());
      return { label, cell, disabled: wanted === null || !editFits(this.state(), wanted) };
    }),
  );

  protected readonly facts = computed(() => {
    const state = this.state();
    return [
      { label: 'Status', value: state.status },
      { label: 'Time', value: formatGameTime(state.endedAt ?? state.t) },
      { label: 'Score', value: String(state.stats.score) },
      { label: 'Shots', value: String(state.stats.shots) },
      { label: 'Cleared', value: String(countCleared(state.stats)) },
    ];
  });

  protected readonly meters = computed((): MeterDefinition[] => {
    const { settings, rainbow, combo, level } = this.state();
    const full = settings.rainbow?.full ?? 0;
    return [
      {
        id: 'rainbow',
        label: 'Rainbow',
        hint: settings.rainbow ? `Now ${rainbow} of ${full} tenths` : 'Off in this mode',
        current: rainbow,
        min: 0,
        max: full,
        edit: (value) => ({ kind: 'rainbow', value }),
      },
      {
        id: 'combo',
        label: 'Combo',
        hint: `Now ${combo}`,
        current: combo,
        min: 0,
        max: MAX_EDIT_VALUE,
        edit: (value) => ({ kind: 'combo', value }),
      },
      {
        id: 'level',
        label: 'Level',
        hint: `Now ${level + 1} of ${settings.levels.length}`,
        current: level + 1,
        min: 1,
        max: settings.levels.length,
        edit: (shown) => ({ kind: 'level', value: shown - 1 }),
      },
    ];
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

  protected paint(row: number, col: number): void {
    const color = this.brush();
    if (this.state().board.rows[row]?.[col] !== color) this.send({ kind: 'cell', row, col, color });
  }

  protected paintNext(index: number): void {
    const edit = this.nextSlots()[index]?.edit(this.brush());
    if (edit) this.send(edit);
  }

  protected send(edit: GameEdit): void {
    if (!this.locked() && editFits(this.state(), edit)) this.edit.emit(edit);
  }
}

function labelOf(cell: Cell): string {
  if (cell === null) return 'empty';
  return cell === RAINBOW ? 'rainbow' : `color ${cell + 1}`;
}
