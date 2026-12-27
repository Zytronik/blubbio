const GLIDE = { duration: 550, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' };

export function glide(element: Element, keyframes: PropertyIndexedKeyframes): Animation | null {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
  return element.animate(keyframes, GLIDE);
}
