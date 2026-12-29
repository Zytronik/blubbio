import type { SoloMode } from '@blubbio/shared';
import { formatGameTime } from './format-time';

const POINTS = new Intl.NumberFormat('en');

export function formatPoints(points: number): string {
  return POINTS.format(points);
}

export function counted(count: number, what: string): string {
  return `${formatPoints(count)} ${what}${count === 1 ? '' : 's'}`;
}

export function formatResult(mode: SoloMode, result: number): string {
  return mode === 'highscore' ? formatPoints(result) : formatGameTime(result);
}
