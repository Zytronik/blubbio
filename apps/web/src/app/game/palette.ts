import type { Palette } from '@blubbio/visuals';

/** Bubble color names in the engine's order: color 0 is `bubble.red` */
const BUBBLE_TOKENS = ['red', 'orange', 'yellow', 'green', 'cyan', 'blue', 'magenta'] as const;

/** The board's colors from the design tokens, read from their CSS variables. */
export function readPalette(element: HTMLElement): Palette {
  const style = getComputedStyle(element);
  const read = (name: string): string => style.getPropertyValue(`--colors-${name}`).trim();
  return {
    bubbles: BUBBLE_TOKENS.map((name) => read(`bubble-${name}`)),
    board: read('bg-surface'),
    line: read('border-subtle'),
    aim: read('fg-muted'),
    danger: read('status-error'),
    text: read('fg-default'),
    font: style.getPropertyValue('--fonts-body').trim(),
  };
}
