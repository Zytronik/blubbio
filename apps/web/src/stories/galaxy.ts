import { componentWrapperDecorator, moduleMetadata } from '@storybook/angular-vite';
import { expect, userEvent, waitFor } from 'storybook/test';
import { css } from 'styled-system/css';
import { FLIGHT_MS } from '../../theme/durations';
import { type Spot, onScreen } from '../app/core/galaxy/galaxy';
import { STAGE } from '../app/core/galaxy/stage';
import { GalaxyLinks } from '../app/features/galaxy-links/galaxy-links';
import { GalaxySky } from '../app/features/galaxy-sky/galaxy-sky';
import { PlayerBadge } from '../app/features/player-badge/player-badge';
import { RankedQueue } from '../app/features/ranked-queue/ranked-queue';
import { withToaster } from './toaster';

export const GALAXY_PAGE = {
  layout: 'fullscreen',
  docs: { story: { inline: false, height: '720px' } },
} as const;

export const AFTER_THE_FLIGHT = { timeout: 2.4 * FLIGHT_MS } as const;

const space = css({ pos: 'relative', isolation: 'isolate', minH: 'screen', overflow: 'clip' });

export const inTheGalaxy = [
  componentWrapperDecorator(
    (story) =>
      `<div class="${space}"><app-galaxy-sky /><app-player-badge />${story}<app-galaxy-links /><app-ranked-queue /></div>`,
  ),
  moduleMetadata({ imports: [GalaxyLinks, GalaxySky, PlayerBadge, RankedQueue] }),
  ...withToaster,
];

const look = css({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: 'stack',
  p: 'section',
  bg: 'bg.canvas',
  color: 'fg.default',
});

const paper = css({ display: 'flex', flexDir: 'column', gap: '16', maxW: 'panel', p: 'section' });

export const onPaper = [
  componentWrapperDecorator(
    (story) => `<div data-galaxy><div data-paper class="${paper}">${story}</div></div>`,
  ),
  ...withToaster,
];

export const inBothGalaxyLooks = (template: string): string => `
  <div data-galaxy>
    <div class="${look}">${template}</div>
    <div data-paper class="${look}">${template}</div>
  </div>
`;

export const ON_A_PHONE = { viewport: { value: 'mobile1' } } as const;
export const ON_A_PHONE_SIDEWAYS = { viewport: { value: 'phoneSideways' } } as const;
export const ON_A_TABLET = { viewport: { value: 'tablet' } } as const;
export const IN_A_LOW_WINDOW = { viewport: { value: 'lowWindow' } } as const;
export const ON_A_TABLET_SIDEWAYS = { viewport: { value: 'tabletSideways' } } as const;

export async function sameHeight(parts: readonly Element[]): Promise<void> {
  const [first, ...others] = parts.map((part) => part.getBoundingClientRect());
  for (const { top, bottom } of others) {
    await expect(Math.abs(top - first!.top)).toBeLessThan(1);
    await expect(Math.abs(bottom - first!.bottom)).toBeLessThan(1);
  }
}

export function linesOf(element: Element): number {
  const text = document.createRange();
  text.selectNodeContents(element);
  return new Set([...text.getClientRects()].map(({ top }) => Math.round(top))).size;
}

export async function pointAt(element: Element): Promise<void> {
  await waitFor(() => userEvent.hover(element));
}

export async function expectOnTheStage(
  element: Element,
  { x, y, size }: Spot,
  within = 1,
): Promise<void> {
  const seen = onScreen(element);
  const unit = Math.min(innerWidth / STAGE.width, innerHeight / STAGE.height);
  const off = [
    seen.size / unit - size,
    (seen.x - innerWidth / 2) / unit + STAGE.width / 2 - x,
    (seen.y - innerHeight / 2) / unit + STAGE.height / 2 - y,
  ];
  await expect(Math.max(...off.map(Math.abs))).toBeLessThan(within);
}

export function smallestGap(elements: readonly (Element | Range)[]): number {
  const boxes = elements.map((element) => element.getBoundingClientRect());
  const gaps = boxes.flatMap((a, index) =>
    boxes
      .slice(index + 1)
      .map((b) => Math.max(b.top - a.bottom, a.top - b.bottom, b.left - a.right, a.left - b.right)),
  );
  return Math.min(...gaps);
}
