import type { Meta, StoryObj } from '@storybook/angular-vite';
import { inject } from '@angular/core';
import { expect, fn, userEvent } from 'storybook/test';
import { css, cx } from 'styled-system/css';
import { failsOnce, startOver } from '../../../stories/fails-once';
import {
  PROFILE,
  SESSIONS,
  SPRINT_FULL_LEADERBOARD,
  SPRINT_SEASONS,
} from '../../../stories/sample-data';
import { withGuestBest } from '../../../stories/solo-lobby';
import { ApiError, PENDING, storyApp } from '../../../stories/story-app';
import { AuthStore } from '../../core/auth/auth.store';
import { PLANET_COLORS } from '../../core/galaxy/galaxy-page';
import { YourBest } from './your-best';

const BOARD = 'GET solo/sprint/leaderboard';

function showing(board: unknown, session: 'user' | 'guest' = 'user'): ReturnType<typeof storyApp> {
  return storyApp({
    session,
    api: {
      'GET profiles/Zytronik': PROFILE,
      'GET solo/sprint/seasons': SPRINT_SEASONS,
      [BOARD]: board,
    },
  });
}

const dark = css.raw({ bg: 'sky.ink', color: 'sky.star' });
const planetsColor = css.raw({ bg: '[var(--planet)]', color: 'sky.ink' });
const space = css.raw({ maxW: 'panel', p: 'section' });
const ON_THE_PLANET = { box: css(dark), space: css(space, planetsColor) };
const IN_THE_PLANETS_COLOR = { box: css(planetsColor), space: css(space, { bg: 'bg.canvas' }) };

const inABox =
  (look: typeof ON_THE_PLANET): Story['render'] =>
  () => ({
    props: { box: look.box, space: cx(PLANET_COLORS.sprint, look.space) },
    template: `
      <div data-galaxy [class]="space"><app-your-best mode="sprint" label="Your best" [class]="box" /></div>
    `,
  });

const meta: Meta<YourBest> = {
  title: 'Features/Your best',
  component: YourBest,
  render: inABox(ON_THE_PLANET),
};
export default meta;

type Story = StoryObj<YourBest>;

export const Loaded: Story = {
  decorators: [showing(SPRINT_FULL_LEADERBOARD)],
  play: async ({ canvas }) => {
    await canvas.findByText('0:50.162');
    await canvas.findByText('#6 global');
  },
};
const SECOND = {
  ...SPRINT_FULL_LEADERBOARD,
  entries: SPRINT_FULL_LEADERBOARD.entries.map((entry) =>
    entry.rank === 6 ? { ...entry, rank: 2 } : entry,
  ),
};
export const InTheTopThree: Story = {
  render: inABox(IN_THE_PLANETS_COLOR),
  decorators: [showing(SECOND)],
  play: async ({ canvas }) => {
    const place = await canvas.findByText('#2 global');
    await expect(getComputedStyle(place).color).not.toBe(
      getComputedStyle(canvas.getByText('Your best')).color,
    );
    await expect(getComputedStyle(place, '::before').backgroundColor).toBe('rgb(11, 12, 29)');
  },
};
const boardAnswer = fn(() => SPRINT_FULL_LEADERBOARD);
let renewSession: () => Promise<unknown>;
export const StaysWhenTheSessionRenews: Story = {
  beforeEach: () => void boardAnswer.mockClear(),
  decorators: [
    storyApp({
      init: () => {
        const auth = inject(AuthStore);
        renewSession = (): Promise<unknown> => auth.refresh();
      },
      api: {
        'POST auth/refresh': () => structuredClone(SESSIONS.user),
        'GET solo/sprint/seasons': SPRINT_SEASONS,
        [BOARD]: boardAnswer,
      },
    }),
  ],
  play: async ({ canvas }) => {
    await canvas.findByText('0:50.162');
    await expect(await renewSession()).toBe('story');
    await new Promise(requestAnimationFrame);
    await canvas.findByText('0:50.162');
    await expect(boardAnswer).toHaveBeenCalledTimes(1);
  },
};
export const InThePlanetsColor: Story = {
  render: inABox(IN_THE_PLANETS_COLOR),
  decorators: [showing(SPRINT_FULL_LEADERBOARD)],
};
export const NotLoadedInThePlanetsColor: Story = {
  render: inABox(IN_THE_PLANETS_COLOR),
  decorators: [showing(new ApiError(503, 'Back soon.'))],
};
export const NoRunsYet: Story = {
  decorators: [showing({ entries: [], you: null })],
  play: async ({ canvas }) => {
    await canvas.findByText('No runs yet');
  },
};
export const Guest: Story = {
  beforeEach: withGuestBest('sprint', SPRINT_SEASONS),
  decorators: [showing(SPRINT_FULL_LEADERBOARD, 'guest')],
  play: async ({ canvas }) => {
    await canvas.findByText('1:02.500');
    await canvas.findByText('In this browser');
  },
};
export const Loading: Story = {
  decorators: [showing(PENDING)],
  play: async ({ canvas }) => {
    await canvas.findByRole('status', { name: 'Loading your best' });
  },
};
export const NotLoaded: Story = {
  decorators: [showing(new ApiError(503, 'Back soon.'))],
  play: async ({ canvas }) => {
    await canvas.findByRole('button', { name: 'try again' });
  },
};
export const TryingAgain: Story = {
  beforeEach: startOver,
  decorators: [showing(failsOnce(PENDING))],
  play: async ({ canvas }) => {
    const retry = await canvas.findByRole('button', { name: 'try again' });
    await userEvent.click(retry);
    await expect(retry).toHaveAttribute('aria-busy', 'true');
  },
};
