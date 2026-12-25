import { applicationConfig, type Meta, type StoryObj } from '@storybook/angular-vite';
import { expect, userEvent, within } from 'storybook/test';
import { OLD_MAC_APP, visitWith } from '../../../stories/desktop-app';
import { storyApp } from '../../../stories/story-app';
import { DESKTOP_SYSTEM } from '../../core/desktop/desktop-app';
import { wait } from '../../core/time/timers';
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
  play: async ({ canvas, canvasElement }) => {
    await expect(await canvas.findByRole('link', { name: 'Desktop app' })).toHaveAttribute(
      'href',
      expect.stringMatching(/\/download$/),
    );
    await expect(canvasElement.querySelector('[title]')).toBeNull();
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
    await expect(canvas.queryByRole('button', { name: 'Exit' })).toBeNull();
    await userEvent.keyboard('{Escape}');
    await wait(50);
    await expect(canvas.queryByRole('dialog')).toBeNull();
  },
};

let closed = 0;

export const InTheDesktopApp: Story = {
  decorators: [storyApp()],
  beforeEach: () => {
    const { close } = window;
    closed = 0;
    window.close = (): void => {
      closed++;
    };
    const leave = visitWith(OLD_MAC_APP);
    return (): void => {
      window.close = close;
      leave();
    };
  },
  play: async ({ canvas }) => {
    const exit = await canvas.findByRole('button', { name: 'Exit' });
    await expect(canvas.queryByRole('link', { name: 'Desktop app' })).toBeNull();
    await userEvent.click(exit);
    await userEvent.click(canvas.getByRole('button', { name: 'Stay' }));
    await expect(canvas.queryByRole('dialog')).toBeNull();
    await expect(closed).toBe(0);
    await userEvent.click(exit);
    const dialog = within(canvas.getByRole('dialog', { name: 'Exit blubb.io?' }));
    await userEvent.click(dialog.getByRole('button', { name: 'Exit' }));
    await expect(closed).toBe(1);
  },
};

export const EscapeInTheDesktopApp: Story = {
  decorators: [storyApp()],
  beforeEach: () => visitWith(OLD_MAC_APP),
  play: async ({ canvas }) => {
    await canvas.findByRole('button', { name: 'Exit' });
    await userEvent.keyboard('{Escape}');
    await canvas.findByRole('dialog', { name: 'Exit blubb.io?' });
    const heldKey = { key: 'Escape', code: 'Escape', repeat: true, bubbles: true };
    document.body.dispatchEvent(new KeyboardEvent('keydown', heldKey));
    await wait(50);
    await expect(canvas.queryByRole('dialog')).not.toBeNull();
    await userEvent.keyboard('{Escape}');
    await wait(50);
    await expect(canvas.queryByRole('dialog')).toBeNull();
  },
};
