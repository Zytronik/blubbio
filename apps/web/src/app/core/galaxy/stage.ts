import { STAGE } from '../../../../theme/screens';
import type { Spot } from './galaxy';

export const WHOLE_STAGE = `0 0 ${STAGE.width} ${STAGE.height}`;

export type Shape = 'wide' | 'narrow';
export type Stop = Readonly<Record<Shape, Spot>> & { gone?: true };

export const units = (count: number): string => `calc(var(--stage) * ${count})`;
