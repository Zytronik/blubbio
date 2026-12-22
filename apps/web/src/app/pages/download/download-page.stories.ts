import { applicationConfig, type Meta, type StoryObj } from '@storybook/angular-vite';
import { expect } from 'storybook/test';
import { storyApp } from '../../../stories/story-app';
import { DESKTOP_SYSTEM, desktopSystem, type DesktopSystem } from '../../core/desktop/desktop-app';
import { DownloadPage } from './download-page';

function on(system: DesktopSystem | null): ReturnType<typeof applicationConfig> {
  return applicationConfig({ providers: [{ provide: DESKTOP_SYSTEM, useValue: system }] });
}

const meta: Meta<DownloadPage> = {
  title: 'Pages/Download/Page',
  component: DownloadPage,
  decorators: [storyApp({ session: null })],
  parameters: { layout: 'fullscreen' },
};
export default meta;

type Story = StoryObj<DownloadPage>;

export const Windows: Story = { decorators: [on('windows')] };

export const Mac: Story = {
  decorators: [on('mac')],
  play: async ({ canvas }) => {
    const [first] = canvas.getAllByRole('link', { name: /^Download for/ });
    await expect(first).toHaveAccessibleName('Download for macOS');
    const yours = canvas.getByText('Your system').closest('section');
    await expect(yours).toContainElement(first ?? null);
  },
};

export const Linux: Story = { decorators: [on('linux')] };

const VISITORS: [userAgent: string, maxTouchPoints: number, system: DesktopSystem | null][] = [
  ['Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/150.0', 10, 'windows'],
  ['Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Version/20.0 Safari/605', 0, 'mac'],
  ['Mozilla/5.0 (X11; Linux x86_64; rv:150.0) Firefox/150.0', 0, 'linux'],
  ['Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Version/20.0 Safari/605', 5, null],
  ['Mozilla/5.0 (iPhone; CPU iPhone OS 20_0 like Mac OS X) Mobile', 5, null],
  ['Mozilla/5.0 (Linux; Android 16; Pixel 10) Chrome/150.0 Mobile', 5, null],
  ['Mozilla/5.0 (X11; Linux x86_64) Chrome/150.0', 10, null],
  ['Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) blubb.io/1.38.0 Electron/45.8.2', 0, null],
];

export const OtherDevice: Story = {
  decorators: [on(null)],
  play: async ({ canvas }) => {
    await expect(canvas.queryByText('Your system')).toBeNull();
  },
};

export const DetectsTheSystem: Story = {
  play: async () => {
    for (const [userAgent, maxTouchPoints, system] of VISITORS)
      await expect(desktopSystem({ userAgent, maxTouchPoints }), userAgent).toBe(system);
  },
};
