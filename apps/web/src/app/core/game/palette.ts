import { type BubbleColors, heptagonColors } from '@blubbio/shared';
import type { Palette } from '@blubbio/visuals';

const BUBBLE_TOKENS = ['red', 'orange', 'yellow', 'green', 'cyan', 'magenta', 'white'] as const;

export function readFont(): string {
  return getComputedStyle(document.documentElement).getPropertyValue('--fonts-body').trim();
}

export function readPalette(element: HTMLElement, bubbles: BubbleColors): Palette {
  const style = getComputedStyle(element);
  const read = (name: string): string => style.getPropertyValue(`--colors-${name}`).trim();
  return {
    bubbles: bubbles.own
      ? heptagonColors(bubbles)
      : BUBBLE_TOKENS.map((name) => read(`bubble-${name}`)),
    rim: read('bubble-rim'),
    shade: read('bubble-shade'),
    board: read('bg-surface'),
    line: read('border-subtle'),
    aim: read('fg-muted'),
    danger: read('status-error'),
    burning: read('bubble-burning'),
    text: read('fg-default'),
    font: readFont(),
  };
}
