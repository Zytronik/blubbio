import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { KeyedTimers } from './keyed-timers';

describe('KeyedTimers', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('runs a timer once and forgets it', () => {
    const timers = new KeyedTimers();
    const run = vi.fn();
    timers.after('a', 100, run);
    expect(timers.has('a')).toBe(true);
    vi.advanceTimersByTime(100);
    expect(run).toHaveBeenCalledOnce();
    expect(timers.has('a')).toBe(false);
  });

  it('replaces a key and stops everything', () => {
    const timers = new KeyedTimers();
    const first = vi.fn();
    const second = vi.fn();
    const ticks = vi.fn();
    timers.after('a', 100, first);
    timers.after('a', 100, second);
    timers.every('b', 10, ticks);
    vi.advanceTimersByTime(100);
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledOnce();
    expect(ticks).toHaveBeenCalledTimes(10);
    timers.stopAll();
    vi.advanceTimersByTime(100);
    expect(ticks).toHaveBeenCalledTimes(10);
    expect(timers.has('b')).toBe(false);
  });
});
