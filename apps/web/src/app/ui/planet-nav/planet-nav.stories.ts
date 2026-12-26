import { signal } from '@angular/core';
import { SOLO_MODES, type SoloMode } from '@blubbio/shared';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, fireEvent, userEvent, waitFor, within } from 'storybook/test';
import { css } from 'styled-system/css';
import { GALAXY_PAGE, pointAt } from '../../../stories/galaxy';
import { storyApp } from '../../../stories/story-app';
import { MODES, MODE_REACH, linkPlaceOf } from '../../core/galaxy/sky-map';
import { GAME_MODE_NAMES } from '../../core/game/mode-names';
import { PlanetNav, type PlanetLink } from './planet-nav';

const PLANETS: readonly PlanetLink<SoloMode>[] = SOLO_MODES.map((name) => ({
  name,
  label: GAME_MODE_NAMES[name],
  path: `/solo/${name}`,
  place: linkPlaceOf(MODES[name].solo, MODE_REACH[name]),
}));
const TAGS = ['100 bubbles', '2 minutes on the clock', 'No refills'];

let picked = signal<SoloMode>('sprint');
let opened: string[] = [];

const meta: Meta<PlanetNav<SoloMode>> = {
  title: 'UI/Planet nav',
  component: PlanetNav,
  parameters: GALAXY_PAGE,
  decorators: [storyApp()],
  args: { label: 'Game modes', planets: PLANETS, labels: 'far' },
  beforeEach: () => {
    picked = signal<SoloMode>('sprint');
    opened = [];
  },
  render: (args) => ({
    props: {
      ...args,
      picked,
      open: (event: Event): void => {
        const link = event.target instanceof Element ? event.target.closest('a') : null;
        opened.push(link?.getAttribute('href') ?? '');
      },
      stage: css({ pos: 'relative', minH: 'screen', bg: 'bg.canvas' }),
    },
    template: `
      <div data-galaxy [class]="stage" (click)="open($event)" (document:keydown)="nav.onKey($event)">
        <app-planet-nav #nav [label]="label" [labels]="labels" [planets]="planets" [(picked)]="picked" />
      </div>
    `,
  }),
};
export default meta;

type Story = StoryObj<PlanetNav<SoloMode>>;

async function landed(link: HTMLElement): Promise<void> {
  await waitFor(() => expect(getComputedStyle(link).pointerEvents).not.toBe('none'));
}

export const NamesFarBelow: Story = {};
const namesClose: Story['args'] = {
  labels: 'near',
  planets: PLANETS.map((planet, index) => ({ ...planet, tag: TAGS[index] })),
};
export const NamesCloseWithTags: Story = { args: namesClose };
export const PickedNameClearsTheGlow: Story = {
  args: namesClose,
  play: async ({ canvas }) => {
    const highscore = await canvas.findByRole('link', { name: /^Highscore/ });
    await pointAt(highscore);
    const { top, height } = highscore.getBoundingClientRect();
    await waitFor(() =>
      expect(highscore.firstElementChild!.getBoundingClientRect().top).toBeGreaterThanOrEqual(
        top + height * 1.25,
      ),
    );
  },
};
export const PickedByMouse: Story = {
  play: async ({ canvas }) => {
    await pointAt(await canvas.findByRole('link', { name: 'Survival' }));
    await expect(picked()).toBe('survival');
  },
};
export const PickedByKeys: Story = {
  play: async ({ canvas }) => {
    const survival = await canvas.findByRole('link', { name: 'Survival' });
    await userEvent.keyboard('{ArrowLeft}');
    await expect(survival).toHaveFocus();
    await expect(picked()).toBe('survival');
    await userEvent.keyboard('{ArrowRight}');
    await expect(picked()).toBe('sprint');
  },
};
export const EnterOpensThePickedOne: Story = {
  play: async ({ canvas }) => {
    await userEvent.keyboard('{ArrowRight}');
    await expect(canvas.getByRole('link', { name: 'Highscore' })).toHaveFocus();
    await pointAt(canvas.getByRole('link', { name: 'Survival' }));
    await userEvent.keyboard('{Enter}');
    await expect(opened).toEqual([expect.stringMatching(/\/solo\/survival$/)]);
  },
};
export const NothingOpensBeforeItLands: Story = {
  play: async ({ canvasElement }) => {
    const nav = within(canvasElement);
    const sprint = await nav.findByRole('link', { name: 'Sprint' });
    await expect(getComputedStyle(sprint).pointerEvents).toBe('none');
    await userEvent.keyboard('{Enter}');
    await expect(opened).toEqual([]);
    await landed(sprint);
    await userEvent.keyboard('{Enter}');
    await expect(opened).toEqual([expect.stringMatching(/\/solo\/sprint$/)]);
  },
};
export const FirstTapPicks: Story = {
  play: async ({ canvas }) => {
    const highscore = await canvas.findByRole('link', { name: 'Highscore' });
    await landed(highscore);
    const tap = async (): Promise<void> => {
      await fireEvent.pointerDown(highscore, { pointerType: 'touch' });
      highscore.focus();
      highscore.click();
    };
    await tap();
    await expect(picked()).toBe('highscore');
    await expect(opened).toEqual([]);
    await tap();
    await expect(opened).toEqual([expect.stringMatching(/\/solo\/highscore$/)]);
  },
};
export const TouchCutShort: Story = {
  play: async ({ canvas }) => {
    const highscore = await canvas.findByRole('link', { name: 'Highscore' });
    await landed(highscore);
    await fireEvent.pointerDown(highscore, { pointerType: 'touch' });
    await fireEvent.pointerCancel(highscore, { pointerType: 'touch' });
    canvas.getByRole('link', { name: 'Sprint' }).click();
    await fireEvent.pointerDown(highscore, { pointerType: 'touch' });
    await userEvent.keyboard('{Enter}');
    await expect(picked()).toBe('sprint');
    await expect(opened).toEqual(Array(2).fill(expect.stringMatching(/\/solo\/sprint$/)));
  },
};
export const BackToTheWindow: Story = {
  play: async ({ canvas }) => {
    await userEvent.keyboard('{ArrowRight}');
    const survival = await canvas.findByRole('link', { name: 'Survival' });
    await pointAt(survival);
    await expect(survival).toHaveFocus();
    const focused = document.activeElement;
    survival.blur();
    if (focused instanceof HTMLElement) focused.focus();
    await expect(picked()).toBe('survival');
  },
};
export const KeysThatDoNothing: Story = {
  play: async ({ canvas }) => {
    await landed(await canvas.findByRole('link', { name: 'Sprint' }));
    await userEvent.keyboard('{Shift>}{ArrowRight}{Enter}{/Shift}{Alt>}{ArrowRight}{/Alt}');
    const heldKey = { key: 'Enter', repeat: true, bubbles: true };
    document.body.dispatchEvent(new KeyboardEvent('keydown', heldKey));
    await expect(picked()).toBe('sprint');
    await expect(opened).toEqual([]);
  },
};
