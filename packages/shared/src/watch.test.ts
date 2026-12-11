import { describe, expect, it } from 'vitest';
import { canWatch, parseWatchEdit } from './watch';

describe('watching', () => {
  it('lets admins watch every game and players only their friends', () => {
    expect(canWatch({ role: 'admin' })).toBe(true);
    expect(canWatch({ role: 'user' }, true)).toBe(true);
    expect(canWatch({ role: 'guest' }, true)).toBe(true);
    expect(canWatch({ role: 'user' })).toBe(false);
  });

  it('reads an edit for a solo game or a seat in a match', () => {
    const edit = { kind: 'garbage', rows: 2 };
    const solo = { target: { kind: 'solo', playerId: 'p1' }, edit };
    const match = { target: { kind: 'match', roomId: 'r1', seat: 1 }, edit };
    expect(parseWatchEdit(solo)).toEqual({ ok: true, value: solo });
    expect(parseWatchEdit(match)).toEqual({ ok: true, value: match });
    for (const wrong of [
      null,
      { target: { kind: 'match', roomId: 'r1', seat: 2 }, edit },
      { target: { kind: 'solo' }, edit },
      { target: solo.target, edit: { kind: 'garbage', rows: 0 } },
    ]) {
      expect(parseWatchEdit(wrong).ok).toBe(false);
    }
  });
});
