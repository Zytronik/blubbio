import type { BubbleColors } from './settings';

export const HEPTAGON_CORNERS = 7;

const LIGHTNESS = 0.74;
const MAX_CHROMA = 0.3;
const CHROMA_STEPS = 16;

type Rgb = [number, number, number];

function linearRgb(lightness: number, chroma: number, hue: number): Rgb {
  const angle = (hue * Math.PI) / 180;
  const a = chroma * Math.cos(angle);
  const b = chroma * Math.sin(angle);
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

function inGamut(rgb: Rgb): boolean {
  return rgb.every((channel) => channel >= 0 && channel <= 1);
}

function fittedChroma(hue: number, wanted: number): number {
  if (inGamut(linearRgb(LIGHTNESS, wanted, hue))) return wanted;
  let low = 0;
  let high = wanted;
  for (let step = 0; step < CHROMA_STEPS; step++) {
    const middle = (low + high) / 2;
    if (inGamut(linearRgb(LIGHTNESS, middle, hue))) low = middle;
    else high = middle;
  }
  return low;
}

function hexChannel(linear: number): string {
  const encoded = linear <= 0.0031308 ? 12.92 * linear : 1.055 * linear ** (1 / 2.4) - 0.055;
  const byte = Math.round(Math.min(1, Math.max(0, encoded)) * 255);
  return byte.toString(16).padStart(2, '0');
}

export function bubbleColor(hue: number, colorfulness: number): string {
  const chroma = fittedChroma(hue, (MAX_CHROMA * colorfulness) / 100);
  return `#${linearRgb(LIGHTNESS, chroma, hue).map(hexChannel).join('')}`;
}

export function heptagonHues(hue: number): number[] {
  return Array.from(
    { length: HEPTAGON_CORNERS },
    (_, corner) => (hue + (corner * 360) / HEPTAGON_CORNERS) % 360,
  );
}

export function heptagonColors({ hue, colorfulness }: BubbleColors): string[] {
  return heptagonHues(hue).map((corner) => bubbleColor(corner, colorfulness));
}
