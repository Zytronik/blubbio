import { inject } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, within } from 'storybook/test';
import { RankedStore } from '../../core/ranked/ranked.store';
import { storyApp } from '../../../stories/story-app';
import { RankedQueue } from './ranked-queue';

const meta: Meta<RankedQueue> = {
  title: 'Components/Ranked queue',
  component: RankedQueue,
};
export default meta;

type Story = StoryObj<RankedQueue>;

// Joined on the ranked page, then gone elsewhere
export const Waiting: Story = {
  decorators: [
    storyApp({
      socket: { 'ranked:watch': { queued: 3, playing: 2, waited: 42_000 } },
      init: () => {
        const ranked = inject(RankedStore);
        void ranked.watch().then(() => ranked.unwatch());
      },
    }),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByText(/Finding a ranked match/)).toBeVisible();
  },
};

export const NotWaiting: Story = { decorators: [storyApp()] };
