import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  FIXED_LADDER,
  MIN_LADDER_PLAYERS,
  UNRANKED_DEVIATION,
  RANKS,
  ladderOf,
  allowedGap,
  pairQueue,
  rankIndex,
  rankProgress,
  rankShares,
  standingOf,
} from './ranked';

describe('ranks', () => {
  it('follows the fixed ladder with few players', () => {
    expect(ladderOf([1600, 1500])).toBe(FIXED_LADDER);
    expect(FIXED_LADDER).toHaveLength(RANKS.length);
  });

  it('starts each rank at its share of the players', () => {
    const ratings = Array.from({ length: 100 }, (_, index) => 2000 - index);
    const ladder = ladderOf(ratings);
    expect(ladder).toHaveLength(RANKS.length);
    expect(ladder[0]).toBe(0);
    expect(ladder.at(-1)).toBe(2000);
    expect(ladder[8]).toBe(2000 - 45);
    expect(ratings.length).toBeGreaterThanOrEqual(MIN_LADDER_PLAYERS);
  });

  it('places a rating in its rank, with the ones around it', () => {
    expect(rankIndex(1500, FIXED_LADDER)).toBe(7);
    const standing = standingOf({ rating: 1500.4, deviation: 60 }, FIXED_LADDER);
    expect(standing).toMatchObject({
      rating: 1500,
      rank: 'b_plus',
      rankAt: 1470,
      previous: { rank: 'b_minus', at: 1410 },
      next: { rank: 'a_minus', at: 1530 },
      unranked: false,
    });
    expect(
      rankProgress({
        ...standing,
        wasRanked: true,
        globalPlace: 1,
        nationalPlace: 1,
        played: 1,
        won: 1,
      }),
    ).toBeCloseTo(0.5, 1);
    expect(standingOf({ rating: 1500, deviation: UNRANKED_DEVIATION }, FIXED_LADDER).unranked).toBe(
      true,
    );
    expect(standingOf({ rating: 3000, deviation: 50 }, FIXED_LADDER).next).toBeNull();
    expect(standingOf({ rating: 500, deviation: 50 }, FIXED_LADDER).previous).toBeNull();
  });
});

describe('matchmaking', () => {
  it('pairs close ratings at once and far ones after a wait', () => {
    const queue = [
      { id: 'a', rating: 1500, since: 0 },
      { id: 'b', rating: 1550, since: 0 },
      { id: 'c', rating: 2000, since: 0 },
    ];
    expect(pairQueue(queue, 0)).toEqual([['a', 'b']]);
    expect(pairQueue(queue.slice(1), 0)).toEqual([]);
    expect(pairQueue(queue.slice(1), 30_000)).toEqual([['b', 'c']]);
  });

  it('serves the longest waiting first, with the closest rating', () => {
    const queue = [
      { id: 'new', rating: 1520, since: 5000 },
      { id: 'old', rating: 1500, since: 0 },
      { id: 'near', rating: 1505, since: 4000 },
    ];
    expect(pairQueue(queue, 5000)).toEqual([['old', 'near']]);
  });
});

describe('rankShares', () => {
  it('counts the players in every rank, empty ranks too', () => {
    const shares = rankShares([5000, 0, 0], FIXED_LADDER);
    expect(shares).toHaveLength(RANKS.length);
    expect(shares.reduce((total, { players }) => total + players, 0)).toBe(3);
    expect(shares[0]).toEqual({ rank: RANKS[0]?.id, players: 2 });
    expect(shares.at(-1)).toEqual({ rank: RANKS.at(-1)?.id, players: 1 });
  });
});

describe('matchmaking for any queue', () => {
  it('pairs each player once, within the gap their wait allows, and leaves no fitting pair apart', async () => {
    const now = 600_000;
    const queues = fc.uniqueArray(
      fc.record({
        id: fc.string({ minLength: 1, maxLength: 4 }),
        rating: fc.integer({ min: 0, max: 3000 }),
        since: fc.integer({ min: now - 30_000, max: now }),
      }),
      { selector: ({ id }) => id, maxLength: 30, size: 'max' },
    );
    await fc.assert(
      fc.property(queues, (queue) => {
        const byId = new Map(queue.map((entry) => [entry.id, entry]));
        const fits = (a: string, b: string): boolean => {
          const [first, second] = [byId.get(a), byId.get(b)];
          if (!first || !second) return false;
          const allowed = Math.max(allowedGap(now - first.since), allowedGap(now - second.since));
          return Math.abs(first.rating - second.rating) <= allowed;
        };
        const pairs = pairQueue(queue, now);
        const paired = pairs.flat();
        expect(new Set(paired).size).toBe(paired.length);
        for (const [a, b] of pairs) expect(fits(a, b)).toBe(true);
        const left = queue.map(({ id }) => id).filter((id) => !paired.includes(id));
        for (const a of left) for (const b of left) if (a !== b) expect(fits(a, b)).toBe(false);
      }),
    );
  });
});
