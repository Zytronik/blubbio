import type { SoloMode } from '@blubbio/shared';
import { formatGameTime } from './format-time';

const POINTS = new Intl.NumberFormat('en');

export function formatPoints(points: number): string {
  return POINTS.format(points);
}

// What a solo leaderboard ranks: a sprint's time or a highscore's points
export function formatResult(mode: SoloMode, result: number): string {
  return mode === 'sprint' ? formatGameTime(result) : formatPoints(result);
}
