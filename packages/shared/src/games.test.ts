import { describe, expect, it } from 'vitest';
import { isBetterResult } from './games';

describe('solo results', () => {
  it('rank sprints by the lowest time and the others by the highest result', () => {
    expect(isBetterResult('sprint', 40_000, 50_000)).toBe(true);
    expect(isBetterResult('highscore', 5000, 4000)).toBe(true);
    expect(isBetterResult('survival', 60_000, 90_000)).toBe(false);
  });

  it('leave a tie to the earlier result', () => {
    expect(isBetterResult('sprint', 40_000, 40_000)).toBe(false);
    expect(isBetterResult('highscore', 5000, 5000)).toBe(false);
  });
});
