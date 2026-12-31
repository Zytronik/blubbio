import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect } from 'storybook/test';
import { css } from 'styled-system/css';
import { ON_A_PHONE } from '../../../stories/galaxy';
import { storyApp } from '../../../stories/story-app';
import { BackLink } from './back-link';

const meta: Meta<BackLink> = {
  title: 'Features/Back link',
  component: BackLink,
  decorators: [storyApp()],
  args: { path: '/solo', label: 'Back' },
  render: (args) => ({
    props: { ...args, space: css({ bg: 'bg.canvas', p: 'section' }) },
    template: `<div data-galaxy [class]="space"><app-back-link [path]="path" [label]="label" /></div>`,
  }),
};
export default meta;

type Story = StoryObj<BackLink>;

export const Back: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: 'Back' })).toHaveAttribute(
      'href',
      expect.stringMatching(/\/solo$/),
    );
  },
};
export const WithAnotherLabel: Story = {
  args: { path: '/multi/rooms', label: 'Leave' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: 'Leave' })).toBeVisible();
  },
};
export const ToAPartOfAPage: Story = {
  args: { path: '/wiki/glossary?from=menu#bagsize' },
  play: async ({ canvas }) => {
    const back = canvas.getByRole<HTMLAnchorElement>('link', { name: 'Back' });
    await expect(back.pathname + back.search + back.hash).toBe('/wiki/glossary?from=menu#bagsize');
  },
};
export const OnAPhone: Story = { globals: ON_A_PHONE };
