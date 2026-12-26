import { inject, provideAppInitializer } from '@angular/core';
import { applicationConfig, type Meta, type StoryObj } from '@storybook/angular-vite';
import { expect } from 'storybook/test';
import { RankedStore } from '../../core/ranked/ranked.store';
import { Galaxy } from '../../core/galaxy/galaxy';
import { GALAXY_PAGE, inTheGalaxy } from '../../../stories/galaxy';
import { IN_THE_QUEUE } from '../../../stories/ranked-queue';
import { storyApp } from '../../../stories/story-app';
import { RankedQueue } from './ranked-queue';

const meta: Meta<RankedQueue> = {
  title: 'Features/Ranked queue',
  component: RankedQueue,
};
export default meta;

type Story = StoryObj<RankedQueue>;

const waiting = storyApp(IN_THE_QUEUE);

export const Waiting: Story = {
  decorators: [waiting],
  play: async ({ canvas }) => {
    await expect(await canvas.findByText(/Finding a ranked match/)).toBeVisible();
  },
};
export const AboveTheMoons: Story = {
  parameters: GALAXY_PAGE,
  decorators: [
    ...inTheGalaxy,
    waiting,
    applicationConfig({
      providers: [provideAppInitializer(() => inject(Galaxy).show('start'))],
    }),
  ],
  play: async ({ canvas }) => {
    const bar = (await canvas.findByRole('status')).getBoundingClientRect();
    const moon = (await canvas.findByRole('link', { name: 'Wiki' })).getBoundingClientRect();
    await expect(bar.bottom <= moon.top || bar.top >= moon.bottom).toBe(true);
  },
};
export const HiddenOnTheRankedPage: Story = {
  decorators: [
    storyApp({
      ...IN_THE_QUEUE,
      init: async (): Promise<void> => {
        inject(RankedStore).shownOnPage.set(true);
        await IN_THE_QUEUE.init();
      },
    }),
  ],
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('status')).toBeNull();
  },
};
export const NotWaiting: Story = { decorators: [storyApp()] };
