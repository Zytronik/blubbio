import { inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, waitFor } from 'storybook/test';
import {
  AFTER_THE_FLIGHT,
  GALAXY_PAGE,
  IN_A_LOW_WINDOW,
  ON_A_PHONE,
  ON_A_PHONE_SIDEWAYS,
  ON_A_TABLET,
  expectOnTheStage,
  inTheGalaxy,
  smallestGap,
} from '../../../stories/galaxy';
import { goesBackTo, openedFrom } from '../../../stories/opened-from';
import { onAComputer } from '../../../stories/on-a-computer';
import { onScreen } from '../../core/galaxy/galaxy';
import { DESKTOP_WINDOW } from '../../core/galaxy/passing-spots';
import { FLIGHT_MS } from '../../../../theme/durations';
import { DownloadPage } from './download-page';

const meta: Meta<DownloadPage> = {
  title: 'Pages/Download/Page',
  component: DownloadPage,
  decorators: inTheGalaxy,
  parameters: GALAXY_PAGE,
};
export default meta;

type Story = StoryObj<DownloadPage>;

function placeOfTheWindow(root: HTMLElement): Element {
  return root.querySelector('main > div:has(app-menu-window)')!;
}

const pageShown = signal(true);
let router: Router;

export const Default: Story = { decorators: onAComputer('mac') };

export const ThePlanetStaysBesideTheWindow: Story = {
  decorators: onAComputer('mac'),
  play: async ({ canvas, canvasElement }) => {
    await waitFor(async () => {
      const planet = canvas.getByText('Desktop app').closest('a')!.querySelector('app-ball')!;
      const window = canvasElement.querySelector('app-menu-window')!;
      const card = canvasElement.querySelector('[data-paper]')!;
      await expect(onScreen(planet).size).toBeGreaterThan(48);
      await expect(planet.getBoundingClientRect().left).toBeGreaterThan(onScreen(window).x);
      await expect(
        smallestGap([planet, window, card, canvas.getByRole('heading', { level: 1 })]),
      ).toBeGreaterThan(0);
    }, AFTER_THE_FLIGHT);
  },
};

export const Visitor: Story = {
  decorators: onAComputer('mac', { session: null }),
  play: goesBackTo('/'),
};
export const OpenedFromWelcome: Story = {
  decorators: [...onAComputer('mac'), openedFrom('download', '/welcome')],
  play: goesBackTo('/'),
};

export const BackFromTheNotificationsToALinkWithAQuery: Story = {
  decorators: [
    ...onAComputer('mac'),
    openedFrom('download', '/welcome', '/notifications'),
    openedFrom('notifications', '/download?from=mail', '/notifications'),
  ],
  play: goesBackTo('/'),
};

export const FliesBackWhileItStillArrives: Story = {
  decorators: [
    ...onAComputer('mac', {
      init: () => {
        router = inject(Router);
      },
    }),
    openedFrom('download', '/'),
  ],
  beforeEach: () => pageShown.set(true),
  render: () => ({
    props: { pageShown },
    template: '@if (pageShown()) { <app-download-page /> }',
  }),
  play: async ({ canvasElement }) => {
    const flying = await waitFor(() => placeOfTheWindow(canvasElement));
    const [arriving] = await waitFor(() => {
      const found = flying.getAnimations();
      if (found.length === 0) throw new Error('The window does not fly in.');
      return found;
    });
    arriving!.pause();
    arriving!.currentTime = FLIGHT_MS / 2;
    const midway = onScreen(flying).size;

    await router.navigateByUrl('/');
    pageShown.set(false);
    await waitFor(() => expect(canvasElement.querySelector('.flying-back')).not.toBeNull());
    for (const animation of flying.getAnimations()) {
      animation.pause();
      animation.currentTime = 0;
    }
    await expect(onScreen(flying).size).toBeCloseTo(midway, 0);
    for (const animation of flying.getAnimations()) animation.currentTime = FLIGHT_MS;
    await expect(onScreen(flying).size).toBeLessThan(midway / 4);
  },
};

function widthOnArrival(root: HTMLElement): number {
  const place = placeOfTheWindow(root);
  for (const arriving of place.getAnimations()) {
    arriving.pause();
    arriving.currentTime = 0;
  }
  return onScreen(place).size;
}

export const UnfoldsFromTheRow: Story = {
  decorators: [...onAComputer('mac'), openedFrom('download', '/')],
  play: async ({ canvas, canvasElement }) => {
    await canvas.findByRole('heading', { level: 1 });
    await expect(widthOnArrival(canvasElement)).toBeLessThan(100);
    for (const arriving of placeOfTheWindow(canvasElement).getAnimations()) arriving.finish();
    await expectOnTheStage(placeOfTheWindow(canvasElement), DESKTOP_WINDOW);
  },
};
export const AppearsInItsPlaceAfterTheNotifications: Story = {
  decorators: [...onAComputer('mac'), openedFrom('download', '/notifications')],
  play: async ({ canvas, canvasElement }) => {
    await canvas.findByRole('heading', { level: 1 });
    await expect(widthOnArrival(canvasElement)).toBeGreaterThan(400);
  },
};

export const AppearsInItsPlaceWhenOpenedDirectly: Story = {
  ...AppearsInItsPlaceAfterTheNotifications,
  decorators: onAComputer('mac'),
};

export const OnAPhone: Story = {
  decorators: onAComputer(null),
  globals: ON_A_PHONE,
  play: async ({ canvasElement }) => {
    const planet = canvasElement.querySelector('main app-menu-moon app-ball')!;
    const shown = canvasElement.querySelector('app-menu-window')!;
    await waitFor(() => expect(smallestGap([planet, shown])).toBeGreaterThan(0));
    await expect(planet.getBoundingClientRect().right).toBeLessThan(innerWidth);
  },
};
export const OnAPhoneSideways: Story = { ...OnAPhone, globals: ON_A_PHONE_SIDEWAYS };
export const OnATablet: Story = { ...OnAPhone, globals: ON_A_TABLET };
export const InALowWindow: Story = {
  decorators: onAComputer('mac'),
  globals: IN_A_LOW_WINDOW,
  play: async ({ canvas, canvasElement }) => {
    const back = canvas.getByRole('link', { name: 'Back' });
    const others = canvas.getByRole('button', { name: 'Linux' });
    const perks = canvas.getByRole('list', { name: 'What the app adds' });
    const station = canvasElement.querySelector('app-signal-station')!;
    await waitFor(() =>
      expect(smallestGap([back, others, perks, station])).toBeGreaterThan(
        onScreen(station).size / 2,
      ),
    );
    await expect(perks.getBoundingClientRect().bottom).toBeLessThan(window.innerHeight);
  },
};
