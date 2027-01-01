import type { Spot } from './galaxy';

export const STAGE = { width: 1440, height: 900 } as const;

export type Shape = 'wide' | 'narrow';
export type Stop = Readonly<Record<Shape, Spot>> & { gone?: true };

export const units = (count: number): string => `calc(var(--stage) * ${count})`;
