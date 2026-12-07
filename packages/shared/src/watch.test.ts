import { describe, expect, it } from 'vitest';
import { canWatch } from './watch';

describe('watching', () => {
  it('lets admins watch every game and players only their friends', () => {
    expect(canWatch({ role: 'admin' })).toBe(true);
    expect(canWatch({ role: 'user' }, true)).toBe(true);
    expect(canWatch({ role: 'guest' }, true)).toBe(true);
    expect(canWatch({ role: 'user' })).toBe(false);
  });
});
