import { describe, expect, it } from 'vitest';
import { isRegistered } from './auth';

describe('accounts', () => {
  it('count users and admins as registered, never guests', () => {
    expect(isRegistered({ role: 'user' })).toBe(true);
    expect(isRegistered({ role: 'admin' })).toBe(true);
    expect(isRegistered({ role: 'guest' })).toBe(false);
  });
});
