import { signal } from '@angular/core';
import {
  applicationConfig,
  componentWrapperDecorator,
  type Meta,
  type StoryObj,
} from '@storybook/angular-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { OLD_MAC_APP, visitWith } from '../../../stories/desktop-app';
import {
  GALAXY_PAGE,
  ON_A_PHONE,
  ON_A_TABLET,
  ON_A_TABLET_SIDEWAYS,
  inTheGalaxy,
  pointAt,
  smallestGap,
} from '../../../stories/galaxy';
import { IN_THE_QUEUE } from '../../../stories/ranked-queue';
import { PROFILE, STANDING } from '../../../stories/sample-data';
import { storyApp } from '../../../stories/story-app';
import { DESKTOP_SYSTEM } from '../../core/desktop/desktop-app';
import { FLIGHT_MS } from '../../../../theme/durations';
import { wait } from '../../core/time/timers';
import { Dialog } from '../../features/dialog/dialog';
import { StartMenuPage } from './start-menu-page';

const RANKED = { 'GET profiles/Zytronik': { ...PROFILE, ranked: STANDING } };

const meta: Meta<StartMenuPage> = {
  title: 'Pages/Start menu/Page',
  component: StartMenuPage,
  parameters: GALAXY_PAGE,
  decorators: inTheGalaxy,
};
export default meta;

type Story = StoryObj<StartMenuPage>;

export const Menu: Story = {
  decorators: [
    storyApp({ api: RANKED }),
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
export const SingleplayerPicked: Story = {
  decorators: [storyApp({ api: RANKED })],
  play: async ({ canvas }) => {
    await pointAt(await canvas.findByRole('link', { name: 'Singleplayer' }));
    await canvas.findByRole('heading', { name: 'Singleplayer' });
    await expect(canvas.getByRole('link', { name: 'Launch Singleplayer' })).toHaveAttribute(
      'href',
      expect.stringMatching(/\/solo$/),
    );
  },
};
export const ConfigurationPicked: Story = {
  decorators: [storyApp({ api: RANKED })],
  play: async ({ canvas }) => {
    await pointAt(await canvas.findByRole('link', { name: 'Configuration' }));
    await canvas.findByRole('heading', { name: 'Configuration' });
  },
};
export const NamesClearOfTheGlow: Story = {
  decorators: [storyApp({ api: RANKED })],
  play: async ({ canvas, canvasElement }) => {
    await canvas.findByRole('link', { name: 'Configuration' });
    await wait(FLIGHT_MS);
    for (const name of ['Configuration', 'Singleplayer']) {
      const link = await canvas.findByRole('link', { name });
      await pointAt(link);
      await wait(900);
      const glows = [...canvasElement.querySelectorAll('circle[r="64"]')]
        .filter((glow) => getComputedStyle(glow.parentElement!).opacity === '1')
        .map((glow) => glow.getBoundingClientRect().bottom);
      const { top } = link.firstElementChild!.getBoundingClientRect();
      await expect(glows).not.toHaveLength(0);
      await expect(Math.max(...glows)).toBeLessThan(top + 14);
    }
  },
};
export const NamesWaitForTheirPlanetsOnTheWayBack: Story = {
  decorators: [
    componentWrapperDecorator((story) => `<div style="--longest-wait: 180ms">${story}</div>`),
    storyApp({ api: RANKED }),
  ],
  play: async ({ canvas }) => {
    const waits = async (name: string): Promise<number> =>
      parseFloat(getComputedStyle(await canvas.findByRole('link', { name })).animationDelay);
    const heading = await canvas.findByRole('heading', { name: 'Start menu' });
    await expect(getComputedStyle(heading).getPropertyValue('--longest-wait')).toBe('180ms');
    for (const name of ['Multiplayer', 'Singleplayer', 'Configuration']) {
      await expect(await waits(name)).toBeGreaterThan(0.4);
    }
  },
};
const open = signal(true);

export const WhileLeaving: Story = {
  beforeEach: () => open.set(true),
  decorators: [storyApp({ api: RANKED })],
  render: () => ({
    props: { open },
    template: '@if (open()) { <app-start-menu-page /> }',
  }),
  play: async ({ canvas }) => {
    const planet = await canvas.findByRole('link', { name: 'Singleplayer' });
    planet.focus();
    open.set(false);
    await waitFor(() => expect(document.body).toHaveFocus());
    await expect(planet).toBeInTheDocument();
  },
};
export const WaitingForARankedMatch: Story = {
  decorators: [
    storyApp({
      api: RANKED,
      ...IN_THE_QUEUE,
    }),
  ],
  play: async ({ canvas }) => {
    const pill = (await canvas.findByRole('status')).closest('[data-galaxy]')!;
    const links = ['Wiki', 'Patch notes', 'Configuration'].map((name) =>
      canvas.getByRole('link', { name }),
    );
    await waitFor(() => {
      scrollTo(0, document.documentElement.scrollHeight);
      const { top, bottom } = pill.getBoundingClientRect();
      const inView = top > 0 && bottom <= innerHeight;
      return expect(inView && links.every((link) => smallestGap([pill, link]) >= 0)).toBe(true);
    });
  },
};
export const BehindADialog: Story = {
  decorators: [storyApp({ api: RANKED })],
  render: () => ({
    moduleMetadata: { imports: [Dialog] },
    template: '<app-start-menu-page /><app-dialog title="What\'s new" />',
  }),
  play: async ({ canvas }) => {
    const dialog = await canvas.findByRole('dialog', { name: "What's new" });
    const { href } = location;
    await userEvent.keyboard('{Enter}{ArrowRight}');
    await wait(100);
    await expect(location.href).toBe(href);
    await expect(dialog).toHaveFocus();
  },
};
export const Guest: Story = { decorators: [storyApp({ session: 'guest' })] };
export const Admin: Story = {
  decorators: [storyApp({ session: 'admin', api: RANKED })],
  play: async ({ canvas }) => {
    await canvas.findByRole('link', { name: 'Admin' });
  },
};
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
    await waitFor(() => expect(canvas.queryByRole('dialog')).toBeNull());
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
    await waitFor(() => expect(canvas.queryByRole('dialog')).toBeNull());
  },
};

export const OnAPhone: Story = {
  globals: ON_A_PHONE,
  decorators: [storyApp({ session: 'guest' })],
  play: async ({ canvas }) => {
    const links = await Promise.all(
      ['Multiplayer', 'Singleplayer', 'Configuration'].map((name) =>
        canvas.findByRole('link', { name }),
      ),
    );
    const account = canvas.getByRole('button', { name: 'make an account' });
    await expect(links.every((link) => smallestGap([account, link]) >= 12)).toBe(true);
  },
};
export const AdminOnAPhone: Story = {
  globals: ON_A_PHONE,
  decorators: [storyApp({ session: 'admin', api: RANKED })],
  play: async ({ canvas }) => {
    const moons = within(await canvas.findByRole('navigation', { name: 'More' }));
    const { bottom } = canvas
      .getByRole('link', { name: 'Launch Multiplayer' })
      .getBoundingClientRect();
    for (const moon of moons.getAllByRole('link')) {
      await expect(moon.getBoundingClientRect().top).toBeGreaterThan(bottom);
    }
  },
};
export const ConfigurationOnAPhone: Story = {
  globals: ON_A_PHONE,
  decorators: [storyApp({ api: RANKED })],
  play: async ({ canvas }) => {
    await pointAt(await canvas.findByRole('link', { name: 'Configuration' }));
    const title = await canvas.findByRole('heading', { name: 'Configuration' });
    const text = document.createRange();
    text.selectNodeContents(title);
    const card = title.parentElement?.getBoundingClientRect() ?? new DOMRect();
    await expect(text.getBoundingClientRect().right).toBeLessThan(card.right - 16);
  },
};
export const OnATabletSideways: Story = {
  globals: ON_A_TABLET_SIDEWAYS,
  decorators: [storyApp({ api: RANKED })],
  play: async ({ canvas, canvasElement }) => {
    const parts = [
      await canvas.findByRole('link', { name: 'Your profile' }),
      canvasElement.querySelector('section[data-paper]')!,
    ];
    await waitFor(() => expect(smallestGap(parts)).toBeGreaterThan(8), { timeout: 3000 });
  },
};
export const OnATablet: Story = {
  globals: ON_A_TABLET,
  decorators: [storyApp({ api: RANKED })],
  play: async ({ canvas }) => {
    const moons = within(await canvas.findByRole('navigation', { name: 'More' }));
    const rows = moons.getAllByRole('link').map(({ offsetTop }) => offsetTop);
    await expect(new Set(rows).size).toBe(1);
  },
};
