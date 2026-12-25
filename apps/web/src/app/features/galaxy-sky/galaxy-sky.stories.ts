import { inject, provideAppInitializer } from '@angular/core';
import { applicationConfig, type Meta, type StoryObj } from '@storybook/angular-vite';
import { expect, waitFor } from 'storybook/test';
import { css } from 'styled-system/css';
import { GALAXY_PAGE } from '../../../stories/galaxy';
import { Galaxy, type GalaxyView, type PlanetName } from '../../core/galaxy/galaxy';
import { GalaxySky } from './galaxy-sky';

let galaxy: Galaxy | null = null;

function showing(
  view: GalaxyView,
  picked: PlanetName = 'multiplayer',
): ReturnType<typeof applicationConfig> {
  return applicationConfig({
    providers: [
      provideAppInitializer(() => {
        galaxy = inject(Galaxy);
        galaxy.showWhileOpen(view);
        galaxy.picked.set(picked);
      }),
    ],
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
