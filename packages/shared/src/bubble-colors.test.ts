import { describe, expect, it } from 'vitest';
import { HEPTAGON_CORNERS, bubbleColor, heptagonColors, heptagonHues } from './bubble-colors';
import { DEFAULT_BUBBLE_COLORS, bubblesError, parseSettings } from './settings';

const HEX = /^#[0-9a-f]{6}$/;

describe('bubble colors', () => {
  it('spreads seven hues evenly from the chosen one', () => {
    const hues = heptagonHues(350);
    expect(hues).toHaveLength(HEPTAGON_CORNERS);
    expect(hues[0]).toBe(350);
    expect(hues[1]).toBeCloseTo((350 + 360 / 7) % 360);
    expect(hues.every((hue) => hue >= 0 && hue < 360)).toBe(true);
  });

  it('gives seven different colors, all of them drawable', () => {
    const colors = heptagonColors(DEFAULT_BUBBLE_COLORS);
    expect(colors.every((color) => HEX.test(color))).toBe(true);
    expect(new Set(colors).size).toBe(HEPTAGON_CORNERS);
  });

  it('turns grey without colorfulness', () => {
    const grey = bubbleColor(120, 0);
    expect(grey.slice(1, 3)).toBe(grey.slice(3, 5));
    expect(grey.slice(3, 5)).toBe(grey.slice(5, 7));
  });

  it('checks and parses the setting, keeping classic colors as null', () => {
    expect(bubblesError(null)).toBeNull();
    expect(bubblesError(DEFAULT_BUBBLE_COLORS)).toBeNull();
    expect(bubblesError({ hue: 360, colorfulness: 50 })).not.toBeNull();
    expect(bubblesError({ hue: 10, colorfulness: 101 })).not.toBeNull();
    expect(parseSettings({}).bubbles).toBeNull();
    expect(parseSettings({ bubbles: { hue: 10.5, colorfulness: 50 } }).bubbles).toBeNull();
    expect(parseSettings({ bubbles: { hue: 10, colorfulness: 50 } }).bubbles).toEqual({
      hue: 10,
      colorfulness: 50,
    });
  });
});
