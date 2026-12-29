import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { NEW_RATING, idle, idleDeviationSql, idlePeriodsUntil, rate, winChance } from './glicko';

function evaluateSql(sql: string): unknown {
  const js = sql
    .replaceAll('LEAST', 'Math.min')
    .replaceAll('SQRT', 'Math.sqrt')
    .replaceAll('POWER', 'Math.pow');
  return Function(`return ${js};`)();
}

describe('glicko-2', () => {
  it('grows the deviation in SQL as idle does', () => {
    for (const rating of [NEW_RATING, { rating: 1800, deviation: 60, volatility: 0.059 }]) {
      for (const days of [0, 1, 30, 400]) {
        const sql = idleDeviationSql(
          String(rating.deviation),
          String(rating.volatility),
          String(days),
        );
        expect(evaluateSql(sql)).toBeCloseTo(idle(rating, days).deviation, 9);
      }
    }
  });

  it('knows after how many idle periods the deviation reaches a limit', () => {
    const settled = { rating: 1600, deviation: 180, volatility: 0.06 };
    const periods = idlePeriodsUntil(settled, 200);
    expect(idle(settled, periods).deviation).toBeGreaterThanOrEqual(200);
    expect(idle(settled, periods - 1).deviation).toBeLessThan(200);
    expect(idlePeriodsUntil({ deviation: 250, volatility: 0.06 }, 200)).toBe(0);
  });

  it("matches Glickman's example", () => {
    const player = { rating: 1500, deviation: 200, volatility: 0.06 };
    const rated = rate(player, [
      { opponent: { rating: 1400, deviation: 30, volatility: 0.06 }, score: 1 },
      { opponent: { rating: 1550, deviation: 100, volatility: 0.06 }, score: 0 },
      { opponent: { rating: 1700, deviation: 300, volatility: 0.06 }, score: 0 },
    ]);
    expect(rated.rating).toBeCloseTo(1464.06, 1);
    expect(rated.deviation).toBeCloseTo(151.52, 1);
    expect(rated.volatility).toBeCloseTo(0.05999, 4);
  });

  it('moves a new player a lot and an established one a little', () => {
    const opponent = { rating: 1500, deviation: 50, volatility: 0.06 };
    const fresh = rate(NEW_RATING, [{ opponent, score: 1 }]);
    const settled = rate({ ...opponent }, [{ opponent, score: 1 }]);
    expect(fresh.rating - 1500).toBeGreaterThan(100);
    expect(settled.rating - 1500).toBeLessThan(15);
    expect(fresh.deviation).toBeLessThan(NEW_RATING.deviation);
  });

  it('grows the deviation while idle, up to a new player', () => {
    const settled = { rating: 1600, deviation: 50, volatility: 0.06 };
    expect(idle(settled, 30).deviation).toBeGreaterThan(50);
    expect(idle(settled, 100_000).deviation).toBe(NEW_RATING.deviation);
    expect(idle(settled, 30).rating).toBe(1600);
  });

  it('gives the better player the better chance', () => {
    const strong = { rating: 1800, deviation: 60, volatility: 0.06 };
    const weak = { rating: 1400, deviation: 60, volatility: 0.06 };
    expect(winChance(strong, weak)).toBeGreaterThan(0.85);
  });
});

describe('glicko-2 for any players', () => {
  const ratings = fc.record({
    rating: fc.double({ min: 0, max: 4000, noNaN: true }),
    deviation: fc.double({ min: 1, max: NEW_RATING.deviation, noNaN: true }),
    volatility: fc.double({ min: 0.01, max: 0.2, noNaN: true }),
  });

  it('splits the win chance between both players', async () => {
    await fc.assert(
      fc.property(ratings, ratings, (player, opponent) => {
        expect(winChance(player, opponent) + winChance(opponent, player)).toBeCloseTo(1, 9);
      }),
    );
  });

  it('raises the winner, lowers the loser and keeps every number in range', async () => {
    await fc.assert(
      fc.property(ratings, ratings, (player, opponent) => {
        const won = rate(player, [{ opponent, score: 1 }]);
        const lost = rate(player, [{ opponent, score: 0 }]);
        expect(won.rating).toBeGreaterThanOrEqual(player.rating);
        expect(lost.rating).toBeLessThanOrEqual(player.rating);
        for (const after of [won, lost]) {
          expect(Number.isFinite(after.rating)).toBe(true);
          expect(after.deviation).toBeGreaterThan(0);
          expect(after.deviation).toBeLessThanOrEqual(NEW_RATING.deviation);
          expect(after.volatility).toBeGreaterThan(0);
        }
      }),
    );
  });
});
