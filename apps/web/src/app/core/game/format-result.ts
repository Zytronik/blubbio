import type { SoloMode } from '@blubbio/shared';
import { formatGameTime } from './format-time';

const POINTS = new Intl.NumberFormat('en');

export function formatPoints(points: number): string {
  return POINTS.format(points);
}

export function formatResult(mode: SoloMode, result: number): string {
  return mode === 'highscore' ? formatPoints(result) : formatGameTime(result);
}
