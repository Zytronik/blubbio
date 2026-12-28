import { PICK_MS } from '../../../../theme/durations';
import { reducedMotion } from './reduced-motion';

const GLIDE = { duration: PICK_MS, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' };

export function glide(element: Element, keyframes: PropertyIndexedKeyframes): Animation | null {
  if (reducedMotion()) return null;
  return element.animate(keyframes, GLIDE);
}
