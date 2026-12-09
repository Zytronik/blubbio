import { describe, expect, it } from 'vitest';
import {
  HEPTAGON_CORNERS,
  closestPair,
  heptagon,
  heptagonColors,
  wheelColor,
} from './bubble-colors';
import { DEFAULT_SETTINGS, bubblesError, parseSettings } from './settings';

const HEX = /^#[0-9a-f]{6}$/;
const DEFAULTS = DEFAULT_SETTINGS.bubbles;
const CLASSIC = ['#ff0000', '#ffa600', '#ffff00', '#00ff00', '#00ffff', '#ff00ff', '#ffffff'];

function distanceOf(hexes: readonly string[]): number {
  return closestPair(hexes)?.distance ?? 0;
}

describe('bubble colors', () => {
  it('spreads seven hues evenly from the chosen one', () => {
    const hues = heptagon({ ...DEFAULTS, hue: 350 }).map(({ hue }) => hue);
    expect(hues).toHaveLength(HEPTAGON_CORNERS);
    expect(hues[0]).toBe(350);
    expect(hues[1]).toBeCloseTo((350 + 360 / 7) % 360);
    expect(hues.every((hue) => hue >= 0 && hue < 360)).toBe(true);
  });

  it('gives seven different colors, all of them drawable', () => {
    const colors = heptagonColors(DEFAULTS);
    expect(colors.every((color) => HEX.test(color))).toBe(true);
    expect(new Set(colors).size).toBe(HEPTAGON_CORNERS);
  });

  it('keeps the default colors apart for red-green color blind players too', () => {
    const defaults = closestPair(heptagonColors(DEFAULTS));
    expect(defaults?.distance).toBeGreaterThan(0.12);
    expect(distanceOf(heptagonColors(DEFAULTS))).toBeGreaterThan(3 * distanceOf(CLASSIC));
  });

  it('keeps most turns of the heptagon at least as distinct as the classic colors', () => {
    const turns = Array.from({ length: 36 }, (_, i) => i * 10);
    const distinct = turns.filter(
      (hue) =>
        distanceOf(heptagonColors({ own: true, hue, colorfulness: 100 })) >= distanceOf(CLASSIC),
    );
    expect(distinct.length).toBeGreaterThan((turns.length * 3) / 4);
  });

  it('names the pair that looks most alike and for whom', () => {
    expect(closestPair(['#ffff00', '#00ff00', '#0000ff'])).toMatchObject({
      colors: ['#ffff00', '#00ff00'],
      vision: 'protan',
    });
    expect(closestPair(['#123456'])).toBeNull();
  });

  it('turns grey without colorfulness', () => {
    const grey = wheelColor(120, 0);
    expect(grey.slice(1, 3)).toBe(grey.slice(3, 5));
    expect(grey.slice(3, 5)).toBe(grey.slice(5, 7));
  });

  it('checks and parses the setting, keeping the classic colors by default', () => {
    expect(bubblesError(DEFAULTS)).toBeNull();
    expect(bubblesError(null)).not.toBeNull();
    expect(bubblesError({ hue: 10, colorfulness: 50 })).not.toBeNull();
    expect(bubblesError({ own: true, hue: 360, colorfulness: 50 })).not.toBeNull();
    expect(bubblesError({ own: true, hue: 10, colorfulness: 101 })).not.toBeNull();
    expect(parseSettings({}).bubbles).toEqual(DEFAULTS);
    expect(parseSettings({ bubbles: { own: true, hue: 10.5, colorfulness: 50 } }).bubbles).toEqual(
      DEFAULTS,
    );
    const own = { own: true, hue: 10, colorfulness: 50 };
    expect(parseSettings({ bubbles: own }).bubbles).toEqual(own);
  });
});
