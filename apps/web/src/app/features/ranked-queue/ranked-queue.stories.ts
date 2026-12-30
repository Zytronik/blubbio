import { inject, provideAppInitializer } from '@angular/core';
import { applicationConfig, type Meta, type StoryObj } from '@storybook/angular-vite';
import { expect, userEvent, waitFor } from 'storybook/test';
import { Galaxy } from '../../core/galaxy/galaxy';
import { AuthStore } from '../../core/auth/auth.store';
import { RankedStore } from '../../core/ranked/ranked.store';
import {
  GALAXY_PAGE,
  IN_A_LOW_WINDOW,
  ON_A_PHONE,
  inTheGalaxy,
  sameHeight,
  smallestGap,
} from '../../../stories/galaxy';
import { IN_THE_QUEUE } from '../../../stories/ranked-queue';
import { serverSends, storyApp } from '../../../stories/story-app';
import { RankedQueue } from './ranked-queue';

let galaxy: Galaxy;
let ranked: RankedStore;
let auth: InstanceType<typeof AuthStore>;

const waiting = storyApp({
  ...IN_THE_QUEUE,
  init: (): void => {
    ranked = inject(RankedStore);
    auth = inject(AuthStore);
  },
});
const inTheStartMenu = [
  ...inTheGalaxy,
  waiting,
  applicationConfig({
    providers: [
      provideAppInitializer(() => {
        galaxy = inject(Galaxy);
        galaxy.show('start');
      }),
    ],
  }),
];

function pillAround(text: HTMLElement): HTMLElement {
  return text.closest<HTMLElement>('[data-galaxy]')!;
}

function strengthOf(pill: HTMLElement): number {
  return Number(getComputedStyle(pill).opacity);
}

const meta: Meta<RankedQueue> = {
  title: 'Features/Ranked queue',
  component: RankedQueue,
  parameters: { layout: 'fullscreen' },
};
export default meta;

type Story = StoryObj<RankedQueue>;

export const InTheCorner: Story = {
  decorators: [waiting],
  play: async ({ canvas }) => {
    const searching = await canvas.findByText('searching');
    await waitFor(() => expect(searching).toBeVisible());
    await expect(canvas.getByRole('timer')).toHaveTextContent(/^0:4\d$/);
    await expect(canvas.getByRole('link', { name: 'Back to Ranked' })).toHaveAttribute(
      'href',
      expect.stringMatching(/\/multi\/ranked$/),
    );
  },
};
export const BesideTheName: Story = {
  parameters: GALAXY_PAGE,
  decorators: inTheStartMenu,
  render: () => ({ template: '' }),
  play: async ({ canvas }) => {
    const pill = pillAround(await canvas.findByRole('status'));
    const bell = canvas.getByRole('link', { name: 'Notifications' });
    const badge = canvas.getByRole('link', { name: 'Your profile' }).parentElement!;
    await waitFor(() => expect(smallestGap([pill, bell, badge])).toBeGreaterThanOrEqual(8));
    await sameHeight([pill, bell, badge]);
  },
};
export const StaysPutAsTheBellFades: Story = {
  parameters: GALAXY_PAGE,
  decorators: inTheStartMenu,
  render: () => ({ template: '' }),
  play: async ({ canvas }) => {
    const pill = pillAround(await canvas.findByRole('status'));
    const bell = canvas.getByRole('link', { name: 'Notifications' });
    await waitFor(() => expect(bell).toBeVisible());
    await waitFor(() => expect(pill.getAnimations()).toHaveLength(0));
    const badge = canvas.getByRole('link', { name: 'Your profile' }).parentElement!;
    const apart = (): number => smallestGap([pill, badge]);
    const before = apart();
    galaxy.show('notifications');
    await waitFor(() => expect(bell).not.toBeVisible());
    await expect(apart()).toBeCloseTo(before, 0);
  },
};
export const BesideTheNameInALowWindow: Story = {
  ...BesideTheName,
  globals: IN_A_LOW_WINDOW,
};
export const OnAPhone: Story = {
  globals: ON_A_PHONE,
  parameters: GALAXY_PAGE,
  decorators: inTheStartMenu,
  render: () => ({ template: '' }),
  play: async ({ canvas }) => {
    const pill = pillAround(await canvas.findByRole('status'));
    await waitFor(() => {
      scrollTo(0, document.documentElement.scrollHeight);
      return expect(
        smallestGap([pill, canvas.getByRole('link', { name: 'Wiki' })]),
      ).toBeGreaterThan(0);
    });
  },
};
export const LeavingTheQueue: Story = {
  parameters: GALAXY_PAGE,
  decorators: inTheStartMenu,
  render: () => ({ template: '' }),
  play: async ({ canvas }) => {
    const pill = pillAround(await canvas.findByRole('status'));
    await waitFor(() => expect(pill.getAnimations()).toHaveLength(0));
    const { width } = pill.getBoundingClientRect();
    await userEvent.click(canvas.getByRole('button', { name: 'Leave queue' }));
    await expect(ranked.queued()).toBe(false);
    await waitFor(() => expect(strengthOf(pill)).toBeLessThan(0.9), { interval: 10 });
    await expect(pill.textContent).toMatch(/0:4\d/);
    await expect(Math.abs(pill.getBoundingClientRect().width - width)).toBeLessThan(2);
    await waitFor(() => expect(canvas.queryByRole('status')).toBeNull());
  },
};
export const TakenOutByTheServer: Story = {
  decorators: [waiting],
  play: async ({ canvas }) => {
    await canvas.findByRole('status');
    serverSends('ranked:queue', null);
    await waitFor(() => expect(canvas.queryByRole('status')).toBeNull());
  },
};
export const QueuedInAnotherTab: Story = {
  decorators: [storyApp()],
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('status')).toBeNull();
    serverSends('ranked:queue', 42_000);
    await expect(await canvas.findByRole('timer')).toHaveTextContent(/^0:4\d$/);
  },
};
export const LoggedOut: Story = {
  decorators: [waiting],
  play: async ({ canvas }) => {
    await canvas.findByRole('status');
    await auth.logout();
    await waitFor(() => expect(canvas.queryByRole('status')).toBeNull());
  },
};
export const TurnsAroundHalfway: Story = {
  parameters: GALAXY_PAGE,
  decorators: inTheStartMenu,
  render: () => ({ template: '' }),
  play: async ({ canvas }) => {
    await canvas.findByRole('status');
    ranked.shownOnPage.set(true);
    await waitFor(() => expect(canvas.queryByRole('status')).toBeNull());
    ranked.shownOnPage.set(false);
    const pill = pillAround(await canvas.findByRole('status'));
    await waitFor(() => expect(strengthOf(pill)).toBeGreaterThan(0.05), { interval: 10 });
    const halfway = strengthOf(pill);
    await expect(halfway).toBeLessThan(0.8);
    ranked.shownOnPage.set(true);
    await waitFor(() => expect(getComputedStyle(pill).pointerEvents).toBe('none'));
    await expect(strengthOf(pill)).toBeLessThan(halfway + 0.15);
    await waitFor(() => expect(canvas.queryByRole('status')).toBeNull());
    ranked.shownOnPage.set(false);
    await waitFor(() => expect(canvas.getAllByRole('status')).toHaveLength(1));
  },
};
export const HiddenOnTheRankedPage: Story = {
  decorators: [
    storyApp({
      ...IN_THE_QUEUE,
      init: () => {
        ranked = inject(RankedStore);
        ranked.shownOnPage.set(true);
      },
    }),
  ],
  play: async ({ canvas }) => {
    await waitFor(() => expect(ranked.queued()).toBe(true));
    await expect(canvas.queryByRole('status')).toBeNull();
  },
};
export const NotWaiting: Story = { decorators: [storyApp()] };
