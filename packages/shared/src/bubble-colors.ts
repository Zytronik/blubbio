import type { BubbleColors } from './settings';

const CORNER_LIGHTNESS = [0.86, 0.74, 0.62, 0.68, 0.8, 0.92, 0.55];

export const HEPTAGON_CORNERS = CORNER_LIGHTNESS.length;
const WHEEL_LIGHTNESS = 0.74;
const MAX_CHROMA = 0.37;
const CHROMA_STEPS = 20;

type Rgb = [number, number, number];
type Lab = [number, number, number];
type Matrix = [Rgb, Rgb, Rgb];

export type Vision = 'normal' | 'deutan' | 'protan';

const VISIONS: readonly Vision[] = ['normal', 'deutan', 'protan'];

const SIMULATIONS: Readonly<Record<Vision, Matrix | null>> = {
  normal: null,
  deutan: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
  protan: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
};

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

function oklab([r, g, b]: Rgb): Lab {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

function inGamut(rgb: Rgb): boolean {
  return rgb.every((channel) => channel >= 0 && channel <= 1);
}

function fittedChroma(lightness: number, hue: number, wanted: number): number {
  if (inGamut(linearRgb(lightness, wanted, hue))) return wanted;
  let low = 0;
  let high = wanted;
  for (let step = 0; step < CHROMA_STEPS; step++) {
    const middle = (low + high) / 2;
    if (inGamut(linearRgb(lightness, middle, hue))) low = middle;
    else high = middle;
  }
  return low;
}

function hexChannel(linear: number): string {
  const encoded = linear <= 0.0031308 ? 12.92 * linear : 1.055 * linear ** (1 / 2.4) - 0.055;
  const byte = Math.round(Math.min(1, Math.max(0, encoded)) * 255);
  return byte.toString(16).padStart(2, '0');
}

function decodedChannel(hex: string, at: number): number {
  const encoded = parseInt(hex.slice(at, at + 2), 16) / 255;
  return encoded <= 0.04045 ? encoded / 12.92 : ((encoded + 0.055) / 1.055) ** 2.4;
}

function rgbOf(hex: string): Rgb {
  return [decodedChannel(hex, 1), decodedChannel(hex, 3), decodedChannel(hex, 5)];
}

function seenAs(rgb: Rgb, vision: Vision): Rgb {
  const matrix = SIMULATIONS[vision];
  if (matrix === null) return rgb;
  const [r, g, b] = rgb;
  const channel = ([x, y, z]: Rgb): number => Math.min(1, Math.max(0, x * r + y * g + z * b));
  return [channel(matrix[0]), channel(matrix[1]), channel(matrix[2])];
}

function color(lightness: number, hue: number, colorfulness: number): string {
  const chroma = fittedChroma(lightness, hue, (MAX_CHROMA * colorfulness) / 100);
  return `#${linearRgb(lightness, chroma, hue).map(hexChannel).join('')}`;
}

export function wheelColor(hue: number, colorfulness: number): string {
  return color(WHEEL_LIGHTNESS, hue, colorfulness);
}

export interface Corner {
  hue: number;
  color: string;
}

export function heptagon({ hue, colorfulness }: BubbleColors): Corner[] {
  return CORNER_LIGHTNESS.map((lightness, i) => {
    const corner = (hue + (i * 360) / HEPTAGON_CORNERS) % 360;
    return { hue: corner, color: color(lightness, corner, colorfulness) };
  });
}

export function heptagonColors(bubbles: BubbleColors): string[] {
  return heptagon(bubbles).map((corner) => corner.color);
}

export interface ClosestPair {
  distance: number;
  colors: [string, string];
  vision: Vision;
}

function distanceSeenBy(a: string, b: string, vision: Vision): number {
  const [l1, a1, b1] = oklab(seenAs(rgbOf(a), vision));
  const [l2, a2, b2] = oklab(seenAs(rgbOf(b), vision));
  return Math.hypot(l1 - l2, a1 - a2, b1 - b2);
}

export function closestPair(hexes: readonly string[]): ClosestPair | null {
  const pairs = hexes.flatMap((a, i) => hexes.slice(i + 1).map((b): [string, string] => [a, b]));
  let closest: ClosestPair | null = null;
  for (const vision of VISIONS) {
    for (const [a, b] of pairs) {
      const distance = distanceSeenBy(a, b, vision);
      if (closest === null || distance < closest.distance) {
        closest = { distance, colors: [a, b], vision };
      }
    }
  }
  return closest;
}
