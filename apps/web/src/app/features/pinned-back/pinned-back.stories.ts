import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, fireEvent } from 'storybook/test';
import { css } from 'styled-system/css';
import { GALAXY_PAGE, ON_A_PHONE } from '../../../stories/galaxy';
import { storyApp } from '../../../stories/story-app';
import { PinnedBack } from './pinned-back';

const meta: Meta<PinnedBack> = {
  title: 'Features/Pinned back',
  component: PinnedBack,
  parameters: GALAXY_PAGE,
  decorators: [storyApp()],
  args: { path: '/solo' },
  render: (args) => ({
    props: {
      ...args,
      space: css({ pos: 'relative', bg: 'bg.canvas', h: '[200dvh]' }),
    },
    template: `<div data-galaxy [class]="space"><app-pinned-back [path]="path" /></div>`,
  }),
};
export default meta;

type Story = StoryObj<PinnedBack>;

export const StaysWhileScrolling: Story = {
  play: async ({ canvas }) => {
    const back = canvas.getByRole('link', { name: 'Back' });
    const before = back.getBoundingClientRect().top;
    scrollTo(0, 300);
    await expect(back.getBoundingClientRect().top).toBe(before);
  },
};
export const ScrollsAwayOnAPhone: Story = {
  globals: ON_A_PHONE,
  play: async ({ canvas }) => {
    const back = canvas.getByRole('link', { name: 'Back' });
    const before = back.getBoundingClientRect().top;
    scrollTo(0, 100);
    await expect(back.getBoundingClientRect().top).toBeLessThan(before);
  },
};
export const LeavesOtherKeysAlone: Story = {
  play: async () => {
    for (const code of ['Tab', 'Enter', 'Space', 'PageDown', 'ArrowDown'])
      await expect(fireEvent.keyDown(document.body, { code })).toBe(true);
  },
};
