import type { Cell, Color } from './board';
import type { Parsed } from './parsed';
import type { Tenths } from './units';

export type GameEdit =
  | { kind: 'cell'; row: number; col: number; color: Cell }
  | { kind: 'current'; color: Color }
  | { kind: 'hold'; color: Color | null }
  | { kind: 'queue'; index: number; color: Color }
  | { kind: 'garbage'; rows: number }
  | { kind: 'clearGarbage' }
  | { kind: 'rainbow'; value: Tenths }
  | { kind: 'combo'; value: number }
  | { kind: 'level'; value: number };

export type EditKind = GameEdit['kind'];

export interface EditInput {
  t: number;
  type: 'edit';
  edit: GameEdit;
}

export const EDIT_KINDS: readonly EditKind[] = [
  'cell',
  'current',
  'hold',
  'queue',
  'garbage',
  'clearGarbage',
  'rainbow',
  'combo',
  'level',
];
export const MAX_EDIT_GARBAGE = 20;
const MAX_EDIT_VALUE = 10_000;
const NOT_AN_EDIT = 'An edit names what it changes and its new values.';

function whole(value: unknown, min: number, max = MAX_EDIT_VALUE): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max;
}

function color(value: unknown): value is Color {
  return whole(value, -1);
}

function editFrom(get: (field: string) => unknown): GameEdit | null {
  const kind = get('kind');
  const value = get('value');
  switch (kind) {
    case 'cell': {
      const [row, col, cell] = [get('row'), get('col'), get('color')];
      if (!whole(row, 0) || !whole(col, 0) || !(cell === null || color(cell))) return null;
      return { kind, row, col, color: cell };
    }
    case 'current': {
      const current = get('color');
      return color(current) ? { kind, color: current } : null;
    }
    case 'hold': {
      const held = get('color');
      return held === null || color(held) ? { kind, color: held } : null;
    }
    case 'queue': {
      const [index, queued] = [get('index'), get('color')];
      return whole(index, 0) && color(queued) ? { kind, index, color: queued } : null;
    }
    case 'garbage': {
      const rows = get('rows');
      return whole(rows, 1, MAX_EDIT_GARBAGE) ? { kind, rows } : null;
    }
    case 'clearGarbage':
      return { kind };
    case 'rainbow':
    case 'combo':
    case 'level':
      return whole(value, 0) ? { kind, value } : null;
    default:
      return null;
  }
}

export function parseGameEdit(value: unknown): Parsed<GameEdit> {
  if (typeof value !== 'object' || value === null) return { ok: false, error: NOT_AN_EDIT };
  const edit = editFrom((field) => Reflect.get(value, field));
  return edit ? { ok: true, value: edit } : { ok: false, error: NOT_AN_EDIT };
}

export function parseEditInput(value: unknown): Parsed<EditInput> {
  if (typeof value !== 'object' || value === null) return { ok: false, error: NOT_AN_EDIT };
  const t: unknown = Reflect.get(value, 't');
  if (Reflect.get(value, 'type') !== 'edit' || !whole(t, 0, Number.MAX_SAFE_INTEGER)) {
    return { ok: false, error: NOT_AN_EDIT };
  }
  const edit = parseGameEdit(Reflect.get(value, 'edit'));
  return edit.ok ? { ok: true, value: { t, type: 'edit', edit: edit.value } } : edit;
}

function editValues(edit: GameEdit): (number | null)[] {
  switch (edit.kind) {
    case 'cell':
      return [edit.row, edit.col, edit.color];
    case 'current':
    case 'hold':
      return [edit.color];
    case 'queue':
      return [edit.index, edit.color];
    case 'garbage':
      return [edit.rows];
    case 'clearGarbage':
      return [];
    case 'rainbow':
    case 'combo':
    case 'level':
      return [edit.value];
  }
}

const EDIT_FIELDS: Readonly<Record<EditKind, readonly string[]>> = {
  cell: ['row', 'col', 'color'],
  current: ['color'],
  hold: ['color'],
  queue: ['index', 'color'],
  garbage: ['rows'],
  clearGarbage: [],
  rainbow: ['value'],
  combo: ['value'],
  level: ['value'],
};

export function encodeEdit(edit: GameEdit): string {
  const values = editValues(edit).map((value) =>
    value === null ? '0.' : `${(value + 2).toString(36)}.`,
  );
  return `${EDIT_KINDS.indexOf(edit.kind).toString(36)}${values.join('')};`;
}

export function decodeEdit(kindCode: string, values: string): GameEdit | null {
  const kind = EDIT_KINDS[parseInt(kindCode, 36)];
  if (kind === undefined) return null;
  const codes = values === '' ? [] : values.slice(0, -1).split('.');
  const fields = EDIT_FIELDS[kind];
  if (codes.length !== fields.length) return null;
  const decoded = new Map<string, unknown>([['kind', kind]]);
  fields.forEach((field, i) => {
    const code = parseInt(codes[i] ?? '', 36);
    decoded.set(field, code === 0 ? null : code - 2);
  });
  return editFrom((field) => decoded.get(field));
}

export function hasEdits(inputs: readonly { type: string }[]): boolean {
  return inputs.some((input) => input.type === 'edit');
}
