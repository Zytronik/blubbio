import { componentWrapperDecorator, moduleMetadata } from '@storybook/angular-vite';
import { css } from 'styled-system/css';
import { GalaxyLinks } from '../app/features/galaxy-links/galaxy-links';
import { GalaxySky } from '../app/features/galaxy-sky/galaxy-sky';
import { withToaster } from './toaster';

export const GALAXY_PAGE = {
  layout: 'fullscreen',
  docs: { story: { inline: false, height: '720px' } },
} as const;

const space = css({ pos: 'relative', isolation: 'isolate', minH: 'screen', overflow: 'clip' });

export const inTheGalaxy = [
  componentWrapperDecorator(
    (story) => `<div class="${space}"><app-galaxy-sky />${story}<app-galaxy-links /></div>`,
  ),
  moduleMetadata({ imports: [GalaxyLinks, GalaxySky] }),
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
export const ON_A_TABLET = { viewport: { value: 'tablet' } } as const;
