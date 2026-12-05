import type { SoloMode } from '@blubbio/shared';
import { formatGameTime } from './format-time';

const POINTS = new Intl.NumberFormat('en');

export function formatPoints(points: number): string {
  return POINTS.format(points);
}

// What a solo leaderboard ranks: a sprint's time, a highscore's points or the time a survival
// run reached
export function formatResult(mode: SoloMode, result: number): string {
  return mode === 'highscore' ? formatPoints(result) : formatGameTime(result);
}
