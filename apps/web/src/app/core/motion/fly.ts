import { FLIGHT_MS } from '../../../../theme/durations';
import { type Spot, onScreen } from '../galaxy/galaxy';
import { reducedMotion } from './reduced-motion';

export interface Pose extends Spot {
  rotate: string;
}

const FLIGHT = {
  duration: FLIGHT_MS,
  easing: 'cubic-bezier(0.65, 0, 0.15, 1)',
};
const ABOVE_THE_PAGES = 1000;

export function poseOf(element: HTMLElement): Pose {
  return {
    ...onScreen(element),
    size: element.offsetWidth,
    rotate: getComputedStyle(element).rotate,
  };
}

export function flightFrom(from: Spot, here: Spot): { translate: string; scale: string } {
  return {
    translate: `${from.x - here.x}px ${from.y - here.y}px`,
    scale: `${from.size / here.size}`,
  };
}

export function flyFrom(element: HTMLElement, from: Pose, depth: number): void {
  if (reducedMotion()) return;
  const { translate, scale } = flightFrom({ ...from, y: from.y - scrollY }, poseOf(element));
  element.animate(
    { translate: [translate, '0 0'], scale: [scale, '1'], rotate: [from.rotate, '0deg'] },
    FLIGHT,
  );
  const zIndex = `${ABOVE_THE_PAGES - depth}`;
  element.animate({ zIndex: [zIndex, zIndex] }, FLIGHT);
}

export async function flyTo(element: HTMLElement, to: Spot): Promise<void> {
  if (reducedMotion()) return;
  const { translate, scale } = flightFrom(to, poseOf(element));
  await element.animate(
    { translate: ['0 0', translate], scale: ['1', scale] },
    { ...FLIGHT, fill: 'forwards' },
  ).finished;
}
