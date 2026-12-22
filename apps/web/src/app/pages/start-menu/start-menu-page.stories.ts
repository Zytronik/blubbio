import { applicationConfig, type Meta, type StoryObj } from '@storybook/angular-vite';
import { expect } from 'storybook/test';
import { storyApp } from '../../../stories/story-app';
import { DESKTOP_SYSTEM } from '../../core/desktop/desktop-app';
import { StartMenuPage } from './start-menu-page';

const meta: Meta<StartMenuPage> = {
  title: 'Pages/Start menu/Page',
  component: StartMenuPage,
  parameters: { layout: 'fullscreen' },
};
export default meta;

type Story = StoryObj<StartMenuPage>;

export const Menu: Story = {
  decorators: [
    storyApp(),
    applicationConfig({ providers: [{ provide: DESKTOP_SYSTEM, useValue: 'mac' }] }),
  ],
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('link', { name: 'Desktop app' })).toHaveAttribute(
      'href',
      expect.stringMatching(/\/download$/),
    );
  },
};
export const Admin: Story = { decorators: [storyApp({ session: 'admin' })] };
export const WithoutDesktopApp: Story = {
  decorators: [
    storyApp(),
    applicationConfig({ providers: [{ provide: DESKTOP_SYSTEM, useValue: null }] }),
  ],
  play: async ({ canvas }) => {
    await canvas.findByRole('link', { name: 'Roadmap' });
    await expect(canvas.queryByRole('link', { name: 'Desktop app' })).toBeNull();
  },
};
