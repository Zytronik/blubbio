import type { Point } from './board';
import type { GameSettings, HandlingSettings } from './settings';

/**
 * The cannon's angle is never stored per frame: it's `angle` at time `since`, turning while a
 * direction is held. That keeps it exact on every machine and in replays.
 */
export interface Aim {
  /** Millidegrees: 90000 is straight up, more is further left */
  angle: number;
  /** Game time of `angle`, in ms */
  since: number;
  left: boolean;
  right: boolean;
  precise: boolean;
}

export const STRAIGHT_UP = 90_000;

/** The angle at game time `t`, in millidegrees */
export function angleAt(
  aim: Aim,
  settings: GameSettings,
  handling: HandlingSettings,
  t: number,
): number {
  const direction = Number(aim.left) - Number(aim.right);
  // Degrees per second are millidegrees per millisecond.
  const speed = aim.precise ? handling.preciseAimSpeed : handling.aimSpeed;
  const angle = aim.angle + direction * speed * (t - aim.since);
  return Math.min(settings.maxAngle * 1000, Math.max(settings.minAngle * 1000, angle));
}

/** Fixes the current angle as the new starting point, before the aim changes. */
export function settleAim(
  aim: Aim,
  settings: GameSettings,
  handling: HandlingSettings,
  t: number,
): void {
  aim.angle = angleAt(aim, settings, handling, t);
  aim.since = t;
}

/**
 * Taylor series instead of `Math.sin`/`Math.cos`: those may differ between JS engines in the last
 * bit, while `+` and `*` never do. Exact to about 1e-12 for |x| ≤ 1.4 (78°).
 */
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

/** Unit vector of a shot at `angle` millidegrees; y grows downwards. */
export function shotDirection(angle: number): Point {
  const fromUp = (((angle - STRAIGHT_UP) / 1000) * Math.PI) / 180;
  const { sin, cos } = sinCos(fromUp);
  return { x: -sin, y: -cos };
}
