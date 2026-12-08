import type { GameState } from '@blubbio/game';
import type { Text } from 'pixi.js';
import { GAP, SIDE, TEXT_PX } from './layout';
import { METER_BOTTOM } from './side';

export interface CountText {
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
const LEVEL_HEIGHT = 1.6;
const LABEL_OFFSET = 0.8;
const TOP = METER_BOTTOM + GAP + COUNT_HEIGHT / 2;
const LEVEL_TOP = TOP + COUNT_HEIGHT * LABEL_OFFSET + GAP + LEVEL_HEIGHT / 2;
const CENTER = -(SIDE + GAP) + SIDE / 2;

export function comboShown(shown: ComboShown, combo: number, now: number): ComboShown {
  return combo === shown.combo ? shown : { combo, since: now };
}

export function drawCombo(
  { count, label }: CountText,
  { combo, since }: ComboShown,
  now: number,
): void {
  const visible = combo >= FIRST_SHOWN;
  count.visible = visible;
  label.visible = visible;
  if (!visible) return;
  const popping = Math.max(0, 1 - (now - since) / POP_MS);
  count.text = String(combo);
  count.scale.set((COUNT_HEIGHT / TEXT_PX) * (1 + POP_GROWTH * popping));
  count.position.set(CENTER, TOP);
  label.position.set(CENTER, TOP + COUNT_HEIGHT * LABEL_OFFSET);
}

export function drawLevel({ count, label }: CountText, { settings, level }: GameState): void {
  const visible = settings.levels.length > 1;
  count.visible = visible;
  label.visible = visible;
  if (!visible) return;
  count.text = String(level + 1);
  count.scale.set(LEVEL_HEIGHT / TEXT_PX);
  count.position.set(CENTER, LEVEL_TOP);
  label.position.set(CENTER, LEVEL_TOP + LEVEL_HEIGHT * LABEL_OFFSET);
}
