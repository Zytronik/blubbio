import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, spyOn, userEvent, waitFor } from 'storybook/test';
import { css } from 'styled-system/css';
import { ON_A_PHONE, ON_A_TABLET_SIDEWAYS } from '../../../../../stories/galaxy';
import { onAComputer } from '../../../../../stories/on-a-computer';
import { withToaster } from '../../../../../stories/toaster';
import {
  type DesktopSystem,
  desktopSystem,
  maybeAComputer,
} from '../../../../core/desktop/desktop-app';
import { DownloadCard } from './download-card';

const sky = css({ p: '32', bg: 'bg.canvas', '--planet': '{colors.moon.desktopApp}' });
const place = css({ stageW: { base: 340, _wide: 450 } });

const meta: Meta<DownloadCard> = {
  title: 'Pages/Download/Features/Download card',
  component: DownloadCard,
  decorators: withToaster,
  render: () => ({
    template: `<div data-galaxy class="${sky}"><app-download-card class="${place}" /></div>`,
  }),
};
export default meta;

type Story = StoryObj<DownloadCard>;

export const Mac: Story = {
  decorators: onAComputer('mac'),
  play: async ({ canvas }) => {
    const download = canvas.getByRole<HTMLAnchorElement>('link', { name: 'Download for macOS' });
    await expect(download.href).toMatch(/blubbio-mac\.dmg$/);
    await waitFor(() => expect(canvas.getByText('Your system')).toBeVisible());
    await expect(canvas.getByRole('list', { name: 'The first start' })).toHaveTextContent(
      'macOS blocks it the first time',
    );
  },
};
export const Windows: Story = { decorators: onAComputer('windows') };
export const Linux: Story = { decorators: onAComputer('linux') };

export const AnotherComputer: Story = {
  decorators: onAComputer('mac'),
  play: async ({ canvas }) => {
    const card = canvas.getByText('Your system').closest('section')!;
    const height = card.offsetHeight;
    for (const name of ['Windows', 'Linux', 'macOS']) {
      await userEvent.click(canvas.getByRole('button', { name }));
      await waitFor(() => expect(canvas.getByRole('heading', { name })).toHaveFocus());
      await expect(canvas.getByRole('link', { name: `Download for ${name}` })).toBeInTheDocument();
      await expect(canvas.queryByRole('button', { name })).toBeNull();
      await expect(card.offsetHeight).toBe(height);
    }
  },
};
export const AnotherComputerInASmallWindow: Story = {
  ...AnotherComputer,
  globals: ON_A_PHONE,
};

export const OnAPhone: Story = {
  decorators: onAComputer(null),
  globals: ON_A_PHONE,
  play: async ({ canvas }) => {
    const copy = spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
    await expect(canvas.queryByText('Your system')).toBeNull();
    await expect(canvas.queryByRole('link', { name: /^Download for/ })).toBeNull();
    await expect(canvas.queryByRole('button', { name: 'macOS' })).toBeNull();
    await userEvent.click(canvas.getByRole('button', { name: 'copy the link' }));
    await expect(copy).toHaveBeenCalledWith(`${location.origin}/download`);
    await canvas.findByText('Link copied');
  },
};
export const OnATabletSideways: Story = {
  decorators: onAComputer(null),
  globals: ON_A_TABLET_SIDEWAYS,
  play: async ({ canvas }) => {
    await canvas.findByRole('button', { name: 'copy the link' });
    await userEvent.click(canvas.getByRole('button', { name: 'Linux' }));
    await canvas.findByRole('link', { name: 'Download for Linux' });
    await expect(canvas.queryByText('Your system')).toBeNull();
  },
};
export const OnALinuxLaptopWithATouchScreenInASmallWindow: Story = {
  ...OnATabletSideways,
  decorators: onAComputer(null, { maybeAComputer: true }),
  globals: ON_A_PHONE,
};

const VISITORS: [
  userAgent: string,
  maxTouchPoints: number,
  system: DesktopSystem | null,
  maybe?: true,
][] = [
  ['Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/150.0', 10, 'windows'],
  ['Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Version/20.0 Safari/605', 0, 'mac'],
  ['Mozilla/5.0 (X11; Linux x86_64; rv:150.0) Firefox/150.0', 0, 'linux'],
  ['Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Version/20.0 Safari/605', 5, null],
  ['Mozilla/5.0 (iPhone; CPU iPhone OS 20_0 like Mac OS X) Mobile', 5, null],
  ['Mozilla/5.0 (Linux; Android 16; Pixel 10) Chrome/150.0 Mobile', 5, null],
  ['Mozilla/5.0 (X11; Linux x86_64) Chrome/150.0', 10, null, true],
  ['Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) blubb.io/1.38.0 Electron/45.8.2', 0, null],
];

export const DetectsTheSystem: Story = {
  decorators: onAComputer(null),
  play: async () => {
    for (const [userAgent, maxTouchPoints, system, maybe = false] of VISITORS) {
      const detected = desktopSystem({ userAgent, maxTouchPoints });
      await expect(detected, userAgent).toBe(system);
      if (detected === null) await expect(maybeAComputer({ userAgent }), userAgent).toBe(maybe);
    }
  },
};
