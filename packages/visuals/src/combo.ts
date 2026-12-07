import type { Text } from 'pixi.js';
import { GAP, SIDE, TEXT_PX } from './layout';
import { METER_BOTTOM } from './side';

export interface ComboText {
  count: Text;
  label: Text;
}

export interface ComboShown {
  combo: number;
  since: number;
}

const FIRST_SHOWN = 2;
const POP_MS = 250;
const POP_GROWTH = 0.5;
const COUNT_HEIGHT = 2.6;
const TOP = METER_BOTTOM + GAP + COUNT_HEIGHT / 2;

export function comboShown(shown: ComboShown, combo: number, now: number): ComboShown {
  return combo === shown.combo ? shown : { combo, since: now };
}

export function drawCombo(
  { count, label }: ComboText,
  { combo, since }: ComboShown,
  now: number,
): void {
  const visible = combo >= FIRST_SHOWN;
  count.visible = visible;
  label.visible = visible;
  if (!visible) return;
  const center = -(SIDE + GAP) + SIDE / 2;
  const popping = Math.max(0, 1 - (now - since) / POP_MS);
  count.text = String(combo);
  count.scale.set((COUNT_HEIGHT / TEXT_PX) * (1 + POP_GROWTH * popping));
  count.position.set(center, TOP);
  label.position.set(center, TOP + COUNT_HEIGHT * 0.8);
}
