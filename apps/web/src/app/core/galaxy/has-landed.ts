export function hasLanded(element: Element): boolean {
  return getComputedStyle(element).pointerEvents !== 'none';
}
