import { describe, expect, it } from 'vitest';
import { parserFrom } from './guards';

describe('parsers', () => {
  it('pass a value its check accepts, and say what the check found wrong', () => {
    const parseEven = parserFrom<number>((value) =>
      typeof value === 'number' && value % 2 === 0 ? null : 'Not even.',
    );
    expect(parseEven(4)).toEqual({ ok: true, value: 4 });
    expect(parseEven(3)).toEqual({ ok: false, error: 'Not even.' });
  });
});
