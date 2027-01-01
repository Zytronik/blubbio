import { inject, provideAppInitializer } from '@angular/core';
import { SOLO_MODES, type SoloMode } from '@blubbio/shared';
import { applicationConfig, type Meta, type StoryObj } from '@storybook/angular-vite';
import { expect, waitFor } from 'storybook/test';
import { css } from 'styled-system/css';
import { GALAXY_PAGE, ON_A_PHONE } from '../../../stories/galaxy';
import { Galaxy, MULTI_PLACES, type GalaxyView, type PlanetName } from '../../core/galaxy/galaxy';
import { GalaxySky } from './galaxy-sky';

let galaxy: Galaxy | null = null;

function showing(
  view: GalaxyView,
  picked: PlanetName = 'multiplayer',
  mode: SoloMode = 'sprint',
): ReturnType<typeof applicationConfig> {
  return applicationConfig({
    providers: [
      provideAppInitializer(() => {
        galaxy = inject(Galaxy);
        galaxy.showWhileOpen(view);
        galaxy.picked.set(picked);
        galaxy.pickedMode.set(mode);
        galaxy.pickedPlace.set('ranked');
      }),
    ],
  });
}

function middleOf(shape: SVGGraphicsElement): number {
  const { x, width } = shape.getBBox();
  return x + width / 2;
}

function litPlanets(sky: HTMLElement): Element[] {
  return [...sky.querySelectorAll('app-planet > svg > g:first-of-type')].filter(
    (glow) => Number(getComputedStyle(glow).opacity) > 0.05,
  );
}

function widestPlanet(sky: HTMLElement): number {
  const planets = [...sky.querySelectorAll('app-planet')];
  return Math.max(...planets.map((planet) => planet.getBoundingClientRect().width));
}

async function landed(): Promise<void> {
  await waitFor(() => expect(galaxy?.settled()).toBe(true), { timeout: 3000 });
}

async function flyPastAndBack(sky: HTMLElement, from: GalaxyView): Promise<void> {
  const planets = [...sky.querySelectorAll('app-planet')];
  await landed();
  const before = widestPlanet(sky);
  galaxy?.show('profile');
  await waitFor(() => expect(widestPlanet(sky)).toBeGreaterThan(2 * before));
  galaxy?.show(from);
  await expect(galaxy?.returned()).toBe(true);
  await landed();
  await waitFor(() => expect(widestPlanet(sky)).toBeLessThan(1.3 * before));
  await expect([...sky.querySelectorAll('app-planet')]).toEqual(planets);
}

async function intoTheStation(sky: HTMLElement): Promise<void> {
  const station = sky.querySelector('app-signal-station')!;
  const from = galaxy!.view()!;
  await landed();
  await expect(station).toBeVisible();
  const afar = station.getBoundingClientRect();
  await expect(afar.width).toBeLessThan(40);
  galaxy?.show('notifications');
  await landed();
  await expect(station.getBoundingClientRect().width).toBeGreaterThan(4 * afar.width);
  galaxy?.show(from);
  await landed();
  const itsLayer = station.closest('app-galaxy-sky > [data-galaxy]')!;
  await expect(getComputedStyle(itsLayer).backgroundColor).toBe('rgba(0, 0, 0, 0)');
  await waitFor(async () => {
    const back = station.getBoundingClientRect();
    await expect(back.width).toBeCloseTo(afar.width, 0);
    await expect(back.x).toBeCloseTo(afar.x, 0);
    await expect(back.y).toBeCloseTo(afar.y, 0);
  });
}

const meta: Meta<GalaxySky> = {
  title: 'Features/Galaxy sky',
  component: GalaxySky,
  parameters: GALAXY_PAGE,
  render: () => ({
    props: { space: css({ pos: 'relative', isolation: 'isolate', minH: 'screen' }) },
    template: `<div [class]="space"><app-galaxy-sky /></div>`,
  }),
};
export default meta;

type Story = StoryObj<GalaxySky>;

export const Welcome: Story = { decorators: [showing('welcome')] };
export const Start: Story = { decorators: [showing('start')] };
export const SingleplayerPicked: Story = { decorators: [showing('start', 'singleplayer')] };
export const ConfigurationPicked: Story = { decorators: [showing('start', 'config')] };
export const Singleplayer: Story = { decorators: [showing('solo')] };
export const HighscorePicked: Story = {
  decorators: [showing('solo', 'singleplayer', 'highscore')],
};
export const SurvivalPicked: Story = {
  decorators: [showing('solo', 'singleplayer', 'survival')],
};
export const Multiplayer: Story = { decorators: [showing('multi')] };
export const Rooms: Story = { decorators: [showing('rooms')] };
export const Room: Story = { decorators: [showing('room')] };
export const Ranked: Story = {
  decorators: [showing('ranked')],
  play: async ({ canvasElement }) => {
    const planet = canvasElement.querySelector('app-planet')!;
    await waitFor(async () => {
      const { top, bottom, width } = planet.getBoundingClientRect();
      await expect(width).toBeGreaterThan(window.innerWidth);
      await expect(top).toBeGreaterThan(window.innerHeight / 2);
      await expect(bottom).toBeGreaterThan(window.innerHeight);
    });
  },
};
export const RoomsPicked: Story = {
  decorators: [showing('multi')],
  play: () => galaxy?.pickedPlace.set('rooms'),
};
export const Sprint: Story = { decorators: [showing('sprint', 'singleplayer', 'sprint')] };
export const Highscore: Story = {
  decorators: [showing('highscore', 'singleplayer', 'highscore')],
  play: async ({ canvasElement }) => {
    const names = [...canvasElement.querySelectorAll<SVGTextElement>('polyline ~ text')];
    await expect(names.length).toBeGreaterThan(0);
    for (const name of names) {
      const stars = name.parentElement!.querySelector('polyline')!;
      await expect(Math.abs(middleOf(name) - middleOf(stars))).toBeLessThan(1);
    }
  },
};
export const Survival: Story = { decorators: [showing('survival', 'singleplayer', 'survival')] };
export const Profile: Story = { decorators: [showing('profile')] };
export const Notifications: Story = { decorators: [showing('notifications')] };
export const DesktopApp: Story = { decorators: [showing('download')] };
export const WelcomeOnAPhone: Story = { globals: ON_A_PHONE, decorators: [showing('welcome')] };
export const StartOnAPhone: Story = { globals: ON_A_PHONE, decorators: [showing('start')] };
export const SingleplayerOnAPhone: Story = { globals: ON_A_PHONE, decorators: [showing('solo')] };
export const MultiplayerOnAPhone: Story = { globals: ON_A_PHONE, decorators: [showing('multi')] };
export const RoomsOnAPhone: Story = { globals: ON_A_PHONE, decorators: [showing('rooms')] };
export const RoomOnAPhone: Story = { globals: ON_A_PHONE, decorators: [showing('room')] };
export const RankedOnAPhone: Story = { globals: ON_A_PHONE, decorators: [showing('ranked')] };
export const NotificationsOnAPhone: Story = {
  globals: ON_A_PHONE,
  decorators: [showing('notifications')],
};

export const SprintOnAPhone: Story = {
  globals: ON_A_PHONE,
  decorators: [showing('sprint', 'singleplayer', 'sprint')],
};
export const HighscoreOnAPhone: Story = {
  globals: ON_A_PHONE,
  decorators: [showing('highscore', 'singleplayer', 'highscore')],
};
export const SurvivalOnAPhone: Story = {
  globals: ON_A_PHONE,
  decorators: [showing('survival', 'singleplayer', 'survival')],
};

export const TheFlight: Story = {
  decorators: [showing('welcome')],
  play: async ({ canvasElement }) => {
    const planets = [...canvasElement.querySelectorAll('app-planet')];
    const before = planets.map((planet) => planet.getBoundingClientRect().x);
    galaxy?.show('start');
    await waitFor(() => {
      const after = planets.map((planet) => planet.getBoundingClientRect().x);
      return expect(after.every((x, i) => Math.abs(x - (before[i] ?? x)) > 1)).toBe(true);
    });
    await expect([...canvasElement.querySelectorAll('app-planet')]).toEqual(planets);
  },
};
export const TheHorizonFliesIntoTheMiddle: Story = {
  decorators: [showing('welcome')],
  play: async ({ canvasElement }) => {
    const home = canvasElement.querySelector('app-home-galaxy')!;
    const bubble = home.getBoundingClientRect();
    await expect(bubble.width).toBeGreaterThan(window.innerWidth / 2);
    await expect(bubble.top).toBeGreaterThan(window.innerHeight / 2);
    await expect(bubble.bottom).toBeGreaterThan(window.innerHeight);
    galaxy?.show('start');
    await waitFor(
      async () => {
        const { top, bottom, width } = home.getBoundingClientRect();
        await expect(width).toBeLessThan(window.innerWidth / 4);
        await expect(top).toBeGreaterThan(0);
        await expect(bottom).toBeLessThan(window.innerHeight);
      },
      { timeout: 3000 },
    );
    await expect(canvasElement.querySelector('app-home-galaxy')).toBe(home);
  },
};
export const FlyPastIntoTheProfile: Story = {
  decorators: [showing('start')],
  play: ({ canvasElement }) => flyPastAndBack(canvasElement, 'start'),
};
export const IntoTheSignalStation: Story = {
  decorators: [showing('start')],
  play: ({ canvasElement }) => intoTheStation(canvasElement),
};
export const IntoTheSignalStationOnAPhone: Story = {
  ...IntoTheSignalStation,
  globals: ON_A_PHONE,
};
export const IntoTheSignalStationFromSprint: Story = {
  decorators: [showing('sprint', 'singleplayer', 'sprint')],
  play: ({ canvasElement }) => intoTheStation(canvasElement),
};
export const IntoTheSignalStationFromTheDesktopApp: Story = {
  decorators: [showing('download')],
  play: ({ canvasElement }) => intoTheStation(canvasElement),
};
export const FlyPastFromSprintIntoTheProfile: Story = {
  decorators: [showing('sprint', 'singleplayer', 'sprint')],
  play: ({ canvasElement }) => flyPastAndBack(canvasElement, 'sprint'),
};
export const ZoomIntoSingleplayer: Story = {
  decorators: [showing('start', 'singleplayer')],
  play: async ({ canvasElement }) => {
    const planets = [...canvasElement.querySelectorAll('app-planet')];
    const modes = planets.slice(-SOLO_MODES.length);
    await expect(modes).toHaveLength(SOLO_MODES.length);
    const widths = (): number[] => modes.map((mode) => mode.getBoundingClientRect().width);
    await waitFor(() => expect(Math.min(...widths())).toBeGreaterThan(10));
    const before = widths();
    galaxy?.show('solo');
    await waitFor(() =>
      expect(widths().every((width, i) => width > 2 * (before[i] ?? width))).toBe(true),
    );
    await expect([...canvasElement.querySelectorAll('app-planet')]).toEqual(planets);
  },
};
export const ZoomIntoMultiplayer: Story = {
  decorators: [showing('start', 'multiplayer')],
  play: async ({ canvasElement }) => {
    const planets = [...canvasElement.querySelectorAll('app-planet')];
    const places = planets.slice(0, MULTI_PLACES.length);
    const widths = (): number[] => places.map((place) => place.getBoundingClientRect().width);
    await waitFor(() => expect(Math.min(...widths())).toBeGreaterThan(10));
    const before = widths();
    galaxy?.show('multi');
    await waitFor(() =>
      expect(widths().every((width, i) => width > 1.8 * (before[i] ?? width))).toBe(true),
    );
    await expect([...canvasElement.querySelectorAll('app-planet')]).toEqual(planets);
  },
};
export const ZoomIntoSurvival: Story = {
  decorators: [showing('solo', 'singleplayer', 'survival')],
  play: async ({ canvasElement }) => {
    const planets = [...canvasElement.querySelectorAll('app-planet')];
    const hole = planets.at(-1)!;
    const middle = (): number => {
      const { x, width } = hole.getBoundingClientRect();
      return (x + width / 2) / innerWidth;
    };
    await waitFor(() => expect(middle()).toBeGreaterThan(0.5));
    galaxy?.show('survival');
    await waitFor(() => expect(middle()).toBeLessThan(0.32), { timeout: 3000 });
    await expect([...canvasElement.querySelectorAll('app-planet')]).toEqual(planets);
  },
};
export const ZoomIntoSprint: Story = {
  decorators: [showing('solo', 'singleplayer', 'sprint')],
  play: async ({ canvasElement }) => {
    const planets = [...canvasElement.querySelectorAll('app-planet')];
    const widest = (): number =>
      Math.max(...planets.map((planet) => planet.getBoundingClientRect().width)) / innerWidth;
    await waitFor(() => expect(widest()).toBeLessThan(0.25));
    galaxy?.show('sprint');
    await waitFor(() => expect(widest()).toBeGreaterThan(0.38), { timeout: 3000 });
    await expect([...canvasElement.querySelectorAll('app-planet')]).toEqual(planets);
  },
};
export const ZoomIntoHighscore: Story = {
  decorators: [showing('solo', 'singleplayer', 'highscore')],
  play: async ({ canvasElement }) => {
    const planets = [...canvasElement.querySelectorAll('app-planet')];
    const inView = (): Element[] =>
      planets.filter((planet) => {
        const { left, right, top, bottom } = planet.getBoundingClientRect();
        return right > 0 && left < innerWidth && bottom > 0 && top < innerHeight;
      });
    await waitFor(() => expect(inView()).toHaveLength(SOLO_MODES.length));
    galaxy?.show('highscore');
    await waitFor(() => expect(inView()).toHaveLength(1), { timeout: 3000 });
    await waitFor(() =>
      expect(inView()[0]!.getBoundingClientRect().width / innerWidth).toBeGreaterThan(0.17),
    );
    await expect([...canvasElement.querySelectorAll('app-planet')]).toEqual(planets);
  },
};
export const LightsUpOnceItHasLanded: Story = {
  decorators: [showing('sprint', 'singleplayer', 'sprint')],
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(widestPlanet(canvasElement) / innerWidth).toBeGreaterThan(0.38));
    const close = widestPlanet(canvasElement);
    galaxy?.show('solo');
    await waitFor(() => expect(widestPlanet(canvasElement)).toBeLessThan(close * 0.6), {
      timeout: 3000,
      interval: 10,
    });
    await expect(litPlanets(canvasElement)).toHaveLength(0);
    await waitFor(() => expect(litPlanets(canvasElement)).toHaveLength(1), { timeout: 3000 });
  },
};
