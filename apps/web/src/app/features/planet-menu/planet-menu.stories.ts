import { applicationConfig, type Meta, type StoryObj } from '@storybook/angular-vite';
import { inject, provideAppInitializer, signal } from '@angular/core';
import { expect, userEvent } from 'storybook/test';
import { css } from 'styled-system/css';
import { GALAXY_PAGE, inTheGalaxy } from '../../../stories/galaxy';
import { storyApp } from '../../../stories/story-app';
import { Galaxy, type MultiPlace } from '../../core/galaxy/galaxy';
import { BODIES, REACH, linkPlaceOf } from '../../core/galaxy/sky-map';
import { type MenuPlanet, PlanetMenu } from './planet-menu';

const about = { label: 'About this place', path: '/wiki' };

const PLANETS: readonly MenuPlanet<MultiPlace>[] = [
  {
    name: 'ranked',
    label: 'First planet',
    tag: 'With a tag',
    path: '/first',
    place: linkPlaceOf(BODIES.ranked.multi, REACH.ranked),
    text: 'What waits on the first planet.',
    about,
    go: 'Open the first planet',
  },
  {
    name: 'rooms',
    label: 'Second planet',
    path: '/second',
    place: linkPlaceOf(BODIES.rooms.multi, REACH.rooms),
    text: 'What waits on the second planet.',
    about,
    go: 'Open the second planet',
  },
];

const picked = signal<MultiPlace>('ranked');

const meta: Meta<PlanetMenu<MultiPlace>> = {
  title: 'Features/Planet menu',
  component: PlanetMenu,
  parameters: GALAXY_PAGE,
  decorators: [
    ...inTheGalaxy,
    storyApp(),
    applicationConfig({
      providers: [provideAppInitializer(() => inject(Galaxy).showWhileOpen('multi'))],
    }),
  ],
  beforeEach: () => picked.set('ranked'),
  render: () => ({
    props: { planets: PLANETS, picked, row: css({ textStyle: 'galaxy.label' }) },
    template: `
      <div data-galaxy>
        <app-planet-menu
          planet="multiplayer"
          label="Planets"
          picks="planet"
          [planets]="planets"
          [(picked)]="picked"
        >
          <p [class]="row">What the page adds to the card.</p>
        </app-planet-menu>
      </div>
    `,
  }),
};
export default meta;

type Story = StoryObj<PlanetMenu<MultiPlace>>;

export const FirstPicked: Story = {
  play: async ({ canvas }) => {
    await canvas.findByRole('heading', { name: 'First planet' });
  },
};
export const ArrowKeysPick: Story = {
  play: async ({ canvas }) => {
    await canvas.findByRole('heading', { name: 'First planet' });
    await userEvent.keyboard('{ArrowRight}');
    await canvas.findByRole('heading', { name: 'Second planet' });
    await expect(canvas.getByRole('link', { name: 'Open the second planet' })).toHaveAttribute(
      'href',
      expect.stringMatching(/\/second$/),
    );
  },
};
