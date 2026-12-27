import { inject } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, userEvent, waitFor } from 'storybook/test';
import { css } from 'styled-system/css';
import { STANDING } from '../../../../../stories/sample-data';
import { IN_THE_QUEUE } from '../../../../../stories/ranked-queue';
import { storyApp } from '../../../../../stories/story-app';
import { withToaster } from '../../../../../stories/toaster';
import { RankedStore } from '../../../../core/ranked/ranked.store';
import { hasLanded } from '../../../../core/galaxy/has-landed';
import { MatchSearch } from './match-search';

const NOT_QUEUED = { 'ranked:watch': { queued: 3, playing: 4, waited: null } };

async function watching(): Promise<void> {
  await inject(RankedStore).watch();
}

const meta: Meta<MatchSearch> = {
  title: 'Pages/Ranked/UI/Match search',
  component: MatchSearch,
  decorators: withToaster,
  render: () => ({
    props: { space: css({ display: 'grid', placeItems: 'center', p: '64', bg: 'bg.canvas' }) },
    template: `<div data-galaxy [class]="space"><app-match-search /></div>`,
  }),
};
export default meta;

type Story = StoryObj<MatchSearch>;

export const NotSearching: Story = {
  decorators: [storyApp({ socket: NOT_QUEUED, init: watching })],
  play: async ({ canvas }) => {
    await canvas.findByRole('button', { name: 'find a match' });
    await expect(canvas.queryByRole('timer')).toBeNull();
    await expect(canvas.getByText('in queue').parentElement).toHaveTextContent('3');
    await expect(canvas.getByText('playing').parentElement).toHaveTextContent('4');
  },
};
export const CountsNotLoaded: Story = { decorators: [storyApp()] };
export const Joining: Story = {
  decorators: [storyApp({ socket: NOT_QUEUED, init: () => inject(RankedStore).joining.set(true) })],
  play: async ({ canvas }) => {
    const button = await canvas.findByRole('button', { name: 'find a match' });
    await expect(button).toBeDisabled();
    await expect(button).toHaveAttribute('aria-busy', 'true');
    await waitFor(() => expect(getComputedStyle(button).opacity).toBe('1'));
  },
};
export const Searching: Story = {
  decorators: [storyApp(IN_THE_QUEUE)],
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('timer')).toHaveTextContent(/^0:4\d$/);
    await expect(canvas.getAllByRole('button')).toHaveLength(1);
    await expect(canvas.getByRole('button')).toHaveAccessibleName('leave queue');
    await expect(canvas.getByText('in queue')).toBeInTheDocument();
  },
};
export const LeavingTheQueue: Story = {
  decorators: [storyApp(IN_THE_QUEUE)],
  play: async ({ canvas }) => {
    const button = await canvas.findByRole('button', { name: 'leave queue' });
    await waitFor(() => expect(hasLanded(button)).toBe(true));
    const timer = canvas.getByRole('timer');
    await userEvent.click(button);
    await waitFor(() => expect(button).toHaveAccessibleName('find a match'));
    await expect(button).toBeEnabled();
    await expect(timer).toHaveTextContent(/^0:4\d$/);
    await waitFor(() => expect(timer).not.toBeVisible());
  },
};
export const ADoubleClickJoinsOnce: Story = {
  decorators: [
    storyApp({ socket: { ...NOT_QUEUED, 'ranked:join': { ok: true } }, init: watching }),
  ],
  play: async ({ canvas }) => {
    const button = await canvas.findByRole('button', { name: 'find a match' });
    await waitFor(() => expect(hasLanded(button)).toBe(true));
    await userEvent.click(button);
    await waitFor(() => expect(button).toHaveAccessibleName('leave queue'));
    button.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 2 }));
    await expect(button).toHaveAccessibleName('leave queue');
  },
};
export const AfterAMatch: Story = {
  decorators: [
    storyApp({
      socket: NOT_QUEUED,
      init: () =>
        inject(RankedStore).result.set({
          won: true,
          change: 14,
          before: STANDING,
          after: STANDING,
        }),
    }),
  ],
  play: async ({ canvas }) => {
    await canvas.findByRole('button', { name: 'play again' });
  },
};
