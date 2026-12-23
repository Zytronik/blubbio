import { UnauthorizedException } from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LOGIN_WINDOW_MS, LoginLimit, MAX_FAILED_LOGINS } from './login-limit';

const right = (): Promise<string> => Promise.resolve('session');
const wrong = (): Promise<string> => Promise.reject(new UnauthorizedException());
const broken = (): Promise<string> => Promise.reject(new Error('The database is away.'));

async function failLogins(limit: LoginLimit, ip: string): Promise<void> {
  for (let attempt = 0; attempt < MAX_FAILED_LOGINS; attempt++) {
    await expect(limit.run(ip, wrong)).rejects.toMatchObject({ status: 401 });
  }
}

describe('LoginLimit', () => {
  let limit: LoginLimit;

  beforeEach(() => {
    vi.useFakeTimers();
    limit = new LoginLimit();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('refuses even the right password after too many wrong ones, until the window ends', async () => {
    await failLogins(limit, '203.0.113.7');
    await expect(limit.run('203.0.113.7', right)).rejects.toMatchObject({ status: 429 });
    vi.advanceTimersByTime(LOGIN_WINDOW_MS);
    await expect(limit.run('203.0.113.7', right)).resolves.toBe('session');
  });

  it('leaves other networks alone', async () => {
    await failLogins(limit, '203.0.113.7');
    await expect(limit.run('203.0.113.8', right)).resolves.toBe('session');
  });

  it('never counts logins that worked', async () => {
    for (let attempt = 0; attempt <= MAX_FAILED_LOGINS; attempt++) {
      await expect(limit.run('203.0.113.7', right)).resolves.toBe('session');
    }
  });

  it('never counts errors that say nothing about the password', async () => {
    for (let attempt = 0; attempt < MAX_FAILED_LOGINS; attempt++) {
      await expect(limit.run('203.0.113.7', broken)).rejects.toThrow('The database is away.');
    }
    await expect(limit.run('203.0.113.7', right)).resolves.toBe('session');
  });

  it('stops guesses sent all at once', async () => {
    const guess = vi.fn(wrong);
    await Promise.allSettled(
      Array.from({ length: MAX_FAILED_LOGINS * 3 }, () => limit.run('203.0.113.7', guess)),
    );
    expect(guess).toHaveBeenCalledTimes(MAX_FAILED_LOGINS);
  });

  it('counts the addresses of one IPv6 network together', async () => {
    await failLogins(limit, '2001:db8:0:1::1');
    await expect(limit.run('2001:db8:0:1:aaaa::2', right)).rejects.toMatchObject({ status: 429 });
    await expect(limit.run('2001:db8:0:2::1', right)).resolves.toBe('session');
    await failLogins(limit, '2001:db8::1');
    await expect(limit.run('2001:db8::2', right)).rejects.toMatchObject({ status: 429 });
  });
});
