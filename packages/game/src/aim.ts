import type { Point } from './board';
import type { GameRules, HandlingSettings } from './settings';

export interface Aim {
  angle: number;
  since: number;
  left: boolean;
  right: boolean;
  toggle: boolean;
}

export const STRAIGHT_UP = 90_000;

export function angleAt(aim: Aim, rules: GameRules, handling: HandlingSettings, t: number): number {
  const direction = Number(aim.left) - Number(aim.right);
  // Degrees per second are millidegrees per millisecond.
  const speed = aim.toggle ? handling.toggleAimSpeed : handling.aimSpeed;
  const angle = aim.angle + direction * speed * (t - aim.since);
  return Math.min(rules.maxAngle * 1000, Math.max(rules.minAngle * 1000, angle));
}

export function settleAim(aim: Aim, rules: GameRules, handling: HandlingSettings, t: number): void {
  aim.angle = angleAt(aim, rules, handling, t);
  aim.since = t;
}

function sinCos(x: number): { sin: number; cos: number } {
  let sinTerm = x;
  let cosTerm = 1;
  let sin = sinTerm;
  let cos = cosTerm;
  for (let n = 1; n <= 9; n++) {
    sinTerm *= (-x * x) / (2 * n * (2 * n + 1));
    cosTerm *= (-x * x) / ((2 * n - 1) * (2 * n));
    sin += sinTerm;
    cos += cosTerm;
  }
  return { sin, cos };
}

export function shotDirection(angle: number): Point {
  const fromUp = (((angle - STRAIGHT_UP) / 1000) * Math.PI) / 180;
  const { sin, cos } = sinCos(fromUp);
  return { x: -sin, y: -cos };
}
