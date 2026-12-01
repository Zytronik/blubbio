/** A random number stream. Only integer operations, so every JS engine draws the same numbers. */
export interface Rng {
  state: number;
}

/** Two independent streams, so garbage someone receives never changes their bubble queue. */
export function seedStreams(seed: number): { bubbles: Rng; garbage: Rng } {
  return { bubbles: { state: seed >>> 0 }, garbage: { state: (seed ^ 0x9e3779b9) >>> 0 } };
}

/** Mulberry32: a 32-bit generator with good statistical quality for its size. */
function nextUint32(rng: Rng): number {
  const a = (rng.state + 0x6d2b79f5) | 0;
  rng.state = a >>> 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return (t ^ (t >>> 14)) >>> 0;
}

/** A whole number in `[0, max)` */
export function randomInt(rng: Rng, max: number): number {
  return Math.floor((nextUint32(rng) / 0x1_0000_0000) * max);
}

/** Removes and returns a random item */
export function takeRandom<T>(rng: Rng, items: T[]): T {
  const [item] = items.splice(randomInt(rng, items.length), 1);
  if (item === undefined) throw new RangeError('No items to take from');
  return item;
}
