import type { Palette } from '@blubbio/visuals';

const BUBBLE_TOKENS = ['red', 'orange', 'yellow', 'green', 'cyan', 'purple', 'white'] as const;

export function readPalette(element: HTMLElement): Palette {
  const style = getComputedStyle(element);
  const read = (name: string): string => style.getPropertyValue(`--colors-${name}`).trim();
  return {
    bubbles: BUBBLE_TOKENS.map((name) => read(`bubble-${name}`)),
    outline: read('bubble-outline'),
    board: read('bg-surface'),
    line: read('border-subtle'),
    aim: read('fg-muted'),
    danger: read('status-error'),
    text: read('fg-default'),
    font: style.getPropertyValue('--fonts-body').trim(),
  };
}
