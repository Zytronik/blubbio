import { type BubbleColors, heptagonColors } from '@blubbio/shared';
import type { Palette } from '@blubbio/visuals';

const BUBBLE_TOKENS = ['red', 'orange', 'yellow', 'green', 'cyan', 'magenta', 'white'] as const;

export function readFont(): string {
  return getComputedStyle(document.documentElement).getPropertyValue('--fonts-body').trim();
}

function reader(element: HTMLElement): (name: string) => string {
  const style = getComputedStyle(element);
  return (name) => style.getPropertyValue(`--colors-${name}`).trim();
}

export function bubbleColors(element: HTMLElement, bubbles: BubbleColors): string[] {
  if (bubbles.own) return heptagonColors(bubbles);
  const read = reader(element);
  return BUBBLE_TOKENS.map((name) => read(`bubble-${name}`));
}

export function readPalette(element: HTMLElement, bubbles: BubbleColors): Palette {
  const read = reader(element);
  return {
    bubbles: bubbleColors(element, bubbles),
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
