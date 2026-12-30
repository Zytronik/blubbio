import { describe, expect, it } from 'vitest';
import { paceOf, placesOver, ratingsBefore, recordsOf, streakOf } from './profile';

describe('ratingsBefore', () => {
  it('walks back from the rating now, one match at a time', () => {
    expect(ratingsBefore(1540, [60, -40, 20])).toEqual([1500, 1560, 1520, 1540]);
  });

  it('is only the rating now without matches', () => {
    expect(ratingsBefore(1500, [])).toEqual([1500]);
  });
});

describe('placesOver', () => {
  const times = [0, 1000, 2000, 3000];
  const always = { rankedFrom: 0, rankedUntil: Infinity };
  const placesAgainst = (...others: Parameters<typeof placesOver>[2]): [number, number][] =>
    placesOver(times, { rating: 1600, changes: [0, 100, 0] }, others).map(({ at, value }) => [
      Date.parse(at),
      value,
    ]);

  it('moves when a match takes the player past another', () => {
    expect(placesAgainst({ ...always, rating: 1550, changes: [0, 0, 0] })).toEqual([
      [0, 2],
      [2000, 1],
    ]);
  });

  it("moves when another player's match takes them past", () => {
    expect(placesAgainst({ ...always, rating: 1700, changes: [0, 0, 300] })).toEqual([
      [0, 1],
      [3000, 2],
    ]);
  });

  it('counts others only while they have a rank', () => {
    expect(
      placesAgainst({ rating: 1900, changes: [0, 0, 0], rankedFrom: 1000, rankedUntil: 3000 }),
    ).toEqual([
      [0, 1],
      [1000, 2],
      [3000, 1],
    ]);
  });
});

describe('recordsOf', () => {
  const runs = [50, 60, 40, 40, 45, 70].map((value, day) => ({ at: `2026-12-0${day + 1}`, value }));

  it('keeps each run that beat all before it', () => {
    expect(recordsOf('sprint', runs).map(({ value }) => value)).toEqual([50, 40]);
    expect(recordsOf('highscore', runs)).toEqual([runs[0], runs[1], runs[5]]);
  });

  it('is empty without runs', () => {
    expect(recordsOf('survival', [])).toEqual([]);
  });
});

describe('streakOf', () => {
  it('counts the last matches that ended alike, below zero when lost', () => {
    expect(streakOf([false, true, true])).toBe(2);
    expect(streakOf([true, false, false, false])).toBe(-3);
    expect(streakOf([true, true])).toBe(2);
    expect(streakOf([])).toBe(0);
  });
});

describe('paceOf', () => {
  it('is per second and per minute of play, and nothing without play', () => {
    expect(paceOf({ playtimeMs: 30_000, shots: 60, attack: 5 })).toEqual({
      bubblesPerSecond: 2,
      attackPerMinute: 10,
    });
    expect(paceOf({ playtimeMs: 0, shots: 0, attack: 0 })).toEqual({
      bubblesPerSecond: null,
      attackPerMinute: null,
    });
  });
});
