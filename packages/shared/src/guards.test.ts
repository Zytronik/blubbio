import { describe, expect, it } from 'vitest';
import { isRecord, parserFrom } from './guards';

interface Point {
  x: number;
  y: number;
}

const parsePoint = parserFrom<Point>(
  (value) =>
    isRecord(value) && typeof value['x'] === 'number' && typeof value['y'] === 'number'
      ? null
      : 'Not a point.',
  { x: 0, y: 0 },
);

describe('parsers', () => {
  it('pass a value its check accepts, and say what the check found wrong', () => {
    expect(parsePoint({ x: 1, y: 2 })).toEqual({ ok: true, value: { x: 1, y: 2 } });
    expect(parsePoint({ x: 1 })).toEqual({ ok: false, error: 'Not a point.' });
  });

  it('keep only the keys of their type', () => {
    expect(parsePoint({ x: 1, y: 2, junk: 'x'.repeat(1000) })).toEqual({
      ok: true,
      value: { x: 1, y: 2 },
    });
  });
});
