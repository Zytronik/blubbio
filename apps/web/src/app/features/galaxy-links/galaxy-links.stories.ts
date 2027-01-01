import {
  EnvironmentInjector,
  createEnvironmentInjector,
  inject,
  runInInjectionContext,
} from '@angular/core';
import type { Role } from '@blubbio/shared';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import {
  AFTER_THE_FLIGHT,
  GALAXY_PAGE,
  IN_A_LOW_WINDOW,
  expectOnTheStage,
  inTheGalaxy,
} from '../../../stories/galaxy';
import { FRIENDS, NO_FRIENDS } from '../../../stories/sample-data';
import { onAComputer } from '../../../stories/on-a-computer';
import type { DesktopSystem } from '../../core/desktop/desktop-app';
import { FriendsStore } from '../../core/channel/friends.store';
import { Galaxy, type GalaxyView, onScreen } from '../../core/galaxy/galaxy';
import { FLIGHT_MS } from '../../../../theme/durations';
import { SATELLITE_BESIDE_WINDOW, SATELLITE_DURING } from '../../core/galaxy/passing-spots';
import { GalaxyLinks } from './galaxy-links';

let galaxy: Galaxy | null = null;
let closeTheView: (() => void) | null = null;
let friendsStore: InstanceType<typeof FriendsStore> | null = null;

function on(
  system: DesktopSystem | null,
  view: GalaxyView = 'welcome',
  session: Role = 'user',
  friends = NO_FRIENDS,
): Story['decorators'] {
  return onAComputer(system, {
    session,
    api: { 'GET friends': friends },
    init: (): void => {
      friendsStore = inject(FriendsStore);
      galaxy = inject(Galaxy);
      const page = createEnvironmentInjector([], inject(EnvironmentInjector));
      closeTheView = (): void => page.destroy();
      runInInjectionContext(page, () => galaxy?.showWhileOpen(view));
    },
  });
}

const meta: Meta<GalaxyLinks> = {
  title: 'Features/Galaxy links',
  component: GalaxyLinks,
  parameters: GALAXY_PAGE,
  decorators: inTheGalaxy,
  render: () => ({ template: '<ng-container />' }),
};
export default meta;

type Story = StoryObj<GalaxyLinks>;

export const OnWelcome: Story = {
  decorators: on('mac'),
  play: async ({ canvas }) => {
    await canvas.findByRole('link', { name: 'Desktop app' });
    await expect(canvas.queryByRole('link', { name: 'Channel' })).toBeNull();
  },
};
export const OnTheStartMenu: Story = {
  decorators: on('mac', 'start'),
  play: async ({ canvas }) => {
    await canvas.findByRole('link', { name: 'Channel' });
    await expect(canvas.queryByRole('link', { name: 'Admin' })).toBeNull();
  },
};
export const ForAnAdmin: Story = {
  decorators: on('mac', 'start', 'admin'),
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('link', { name: 'Admin' })).toBeInTheDocument();
  },
};
export const FriendRequests: Story = {
  decorators: on('mac', 'start', 'user', FRIENDS),
  play: async ({ canvas }) => {
    await friendsStore?.load();
    await canvas.findByRole('link', { name: `Channel (${FRIENDS.incoming.length})` });
  },
};
export const Focused: Story = {
  decorators: on('mac'),
  play: async ({ canvas }) => {
    const notes = await canvas.findByRole('link', { name: 'Patch notes' });
    await userEvent.tab();
    await userEvent.tab();
    await userEvent.tab();
    await expect(notes).toHaveFocus();
  },
};
function isTurned(element: Element): boolean {
  return parseFloat(getComputedStyle(element).rotate) > 0;
}

export const EveryMoonHasTheTinyTurn: Story = {
  decorators: on('mac', 'start', 'admin'),
  play: async ({ canvas }) => {
    const row = (await canvas.findByRole('link', { name: 'Admin' })).closest('nav')!;
    for (const link of within(row).getAllByRole('link')) {
      const whatMoves = [...link.querySelectorAll(':has(app-menu-moon)')].filter(isTurned);
      await expect(whatMoves).toHaveLength(2);
    }
  },
};
export const NoDesktopApp: Story = {
  decorators: on(null),
  play: async ({ canvas }) => {
    await canvas.findByRole('link', { name: 'Wiki' });
    await expect(canvas.queryByRole('link', { name: 'Desktop app' })).toBeNull();
  },
};
export const StayWhileThePageChanges: Story = {
  decorators: on('mac'),
  play: async ({ canvas }) => {
    const wiki = await canvas.findByRole('link', { name: 'Wiki' });
    const before = wiki.offsetLeft;
    galaxy?.show('start');
    await canvas.findByRole('link', { name: 'Roadmap' });
    await expect(canvas.getByRole('link', { name: 'Wiki' })).toBe(wiki);
    await expect(wiki.offsetLeft).toBe(before);
  },
};
function opacityOf(element: Element | null): number {
  return element ? Number(getComputedStyle(element).opacity) * opacityOf(element.parentElement) : 1;
}

function faded(element: Element): Element {
  return getComputedStyle(element).opacity === '0' ? element : faded(element.parentElement!);
}

export const FirefoxDrawsTheMoonsThatFlyIn: Story = {
  decorators: on('mac', 'download'),
  play: async ({ canvas }) => {
    const wiki = (await canvas.findByText('Wiki')).closest('a')!;
    for (const arriving of wiki.getAnimations()) arriving.finish();
    const flying = faded(wiki.querySelector('app-menu-moon')!);
    await expect(getComputedStyle(flying).transform).not.toBe('none');
  },
};

export const BackBeforeTheMoonsArrived: Story = {
  decorators: on('mac', 'download'),
  play: async ({ canvas }) => {
    const wiki = (await canvas.findByText('Wiki')).closest('a')!;
    const drawing = wiki.querySelector('app-menu-moon')!;
    for (const arriving of wiki.getAnimations()) {
      arriving.pause();
      arriving.currentTime = Number(arriving.effect!.getComputedTiming().endTime) - 1;
    }
    galaxy?.show('start');
    await waitFor(() => expect(wiki.closest('nav')!.inert).toBe(false));
    await expect(opacityOf(drawing)).toBeLessThan(0.1);
    await waitFor(() => expect(opacityOf(drawing)).toBeGreaterThan(0.9), AFTER_THE_FLIGHT);
  },
};
export const NoClicksOnMoonsStillFlyingHome: Story = {
  decorators: on('mac', 'download'),
  play: async ({ canvas }) => {
    const notes = (await canvas.findByText('Patch notes')).closest('a')!;
    const drawing = notes.querySelector('app-menu-moon')!;
    const underTheMouse = (): Element | null => {
      const { x, y } = onScreen(drawing);
      return document.elementFromPoint(x, y);
    };
    await waitFor(() => expect(galaxy?.settled()).toBe(true), AFTER_THE_FLIGHT);
    galaxy?.show('start');
    await waitFor(() => expect(notes.closest('nav')!.inert).toBe(false));
    await expect(underTheMouse()).not.toBeNull();
    await expect(notes).not.toContainElement(underTheMouse() as HTMLElement);
    await waitFor(
      () => expect(notes).toContainElement(underTheMouse() as HTMLElement),
      AFTER_THE_FLIGHT,
    );
  },
};
export const InsideTheDesktopApp: Story = {
  decorators: on('mac', 'start'),
  play: async ({ canvas }) => {
    const satellite = await canvas.findByRole('link', { name: 'Desktop app' });
    const row = satellite.closest('nav')!;
    await waitFor(() => expect(galaxy?.settled()).toBe(true), AFTER_THE_FLIGHT);
    const planet = satellite.querySelector('app-ball')!;
    const wiki = canvas.getByRole('link', { name: 'Wiki' }).querySelector('app-menu-moon')!;
    const atHome = onScreen(planet);
    galaxy?.show('download');
    await waitFor(async () => {
      await expect(opacityOf(wiki)).toBe(0);
      await expectOnTheStage(planet, SATELLITE_BESIDE_WINDOW);
    }, AFTER_THE_FLIGHT);
    await expect(row.inert).toBe(true);
    await expect(satellite).toHaveStyle({ opacity: '1' });
    galaxy?.show('start');
    await waitFor(async () => {
      await expect(opacityOf(wiki)).toBe(1);
      await expect(onScreen(planet).y).toBeCloseTo(atHome.y, 0);
    }, AFTER_THE_FLIGHT);
    await expect(row.inert).toBe(false);
    await expect(canvas.getByRole('link', { name: 'Desktop app' })).toBe(satellite);
    await expect(onScreen(planet).size).toBeCloseTo(atHome.size, 0);
  },
};
export const InsideTheDesktopAppInALowWindow: Story = {
  ...InsideTheDesktopApp,
  globals: IN_A_LOW_WINDOW,
};
export const InsideTheDesktopAppOnAnUnknownComputer: Story = {
  decorators: on(null, 'download'),
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('Desktop app')).toBeInTheDocument();
    galaxy?.show('start');
    await waitFor(() => expect(canvas.queryByText('Desktop app')).toBeNull(), AFTER_THE_FLIGHT);
  },
};
export const FliesPastOnTheWayToTheNotifications: Story = {
  decorators: on('mac', 'download'),
  play: async ({ canvas }) => {
    const planet = (await canvas.findByText('Desktop app')).closest('a')!;
    const ball = planet.querySelector('app-ball')!;
    const besideTheWindow = (): Promise<void> => expectOnTheStage(ball, SATELLITE_BESIDE_WINDOW);
    await waitFor(besideTheWindow, AFTER_THE_FLIGHT);
    for (const page of ['notifications', 'profile'] as const) {
      galaxy?.show(page);
      await waitFor(() => expectOnTheStage(ball, SATELLITE_DURING[page], 2), AFTER_THE_FLIGHT);
      await waitFor(() => expect(opacityOf(ball)).toBe(0), AFTER_THE_FLIGHT);
      await expect(planet.closest('nav')!.inert).toBe(true);
      galaxy?.show('download');
      await waitFor(besideTheWindow, AFTER_THE_FLIGHT);
      await waitFor(() => expect(opacityOf(ball)).toBe(1));
    }
  },
};
export const ComesBackWithTheWindow: Story = {
  decorators: on('mac', 'download'),
  play: async ({ canvas }) => {
    const planet = (await canvas.findByText('Desktop app')).closest('a')!;
    const ball = planet.querySelector('app-ball')!;
    const flights = (): Animation[] => planet.getAnimations({ subtree: true });
    await waitFor(() => expect(opacityOf(ball)).toBe(1), AFTER_THE_FLIGHT);
    galaxy?.show('notifications');
    await waitFor(() => expect(opacityOf(ball)).toBe(0), AFTER_THE_FLIGHT);
    galaxy?.show('download');
    await waitFor(() => expect(flights()).not.toHaveLength(0));
    for (const flying of flights()) {
      flying.pause();
      flying.currentTime = FLIGHT_MS / 2;
    }
    await expect(onScreen(ball).y).toBeGreaterThan(0);
  },
};
export const InsideTheDesktopAppAfterMultiplayer: Story = {
  decorators: on('mac', 'multi'),
  play: async ({ canvas }) => {
    await waitFor(() => expect(galaxy?.sky()).toBe('multi'));
    await expect(canvas.queryByText('Wiki')).toBeNull();
    galaxy?.show('download');
    const planet = (await canvas.findByText('Desktop app')).closest('a')!;
    await waitFor(
      () => expect(opacityOf(planet.querySelector('app-ball'))).toBe(1),
      AFTER_THE_FLIGHT,
    );
  },
};
export const GoneOnAPageWithoutTheSky: Story = {
  decorators: on('mac', 'download'),
  play: async ({ canvas }) => {
    await canvas.findByText('Desktop app');
    galaxy?.show('notifications');
    await waitFor(() => expect(galaxy?.passing()).toBe('notifications'));
    closeTheView?.();
    await waitFor(() => expect(canvas.queryByText('Desktop app')).toBeNull());
  },
};
export const GoneOnSingleplayer: Story = {
  decorators: on('mac', 'start'),
  play: async ({ canvas }) => {
    await canvas.findByRole('link', { name: 'Wiki' });
    galaxy?.show('solo');
    await waitFor(() => expect(canvas.queryByRole('link', { name: 'Wiki' })).toBeNull());
  },
};
