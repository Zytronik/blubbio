import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, within } from 'storybook/test';
import { WIKI_SETTINGS } from '../../../stories/sample-data';
import { storyApp } from '../../../stories/story-app';
import { WikiHint } from './wiki-hint';

const meta: Meta<WikiHint> = {
  title: 'UI/Wiki hint',
  component: WikiHint,
  decorators: [storyApp({ session: null, api: WIKI_SETTINGS })],
};
export default meta;

type Story = StoryObj<WikiHint>;

export const Page: Story = {
  render: () => ({ template: `<app-wiki-hint page="survival" />` }),
};
export const Setting: Story = {
  render: () => ({ template: `<app-wiki-hint setting="bagSize" />` }),
};
// Hovered or focused: the short form shows
export const Shown: Story = {
  render: () => ({ template: `<app-wiki-hint page="burning-bubbles" />` }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    (await canvas.findByRole('link')).focus();
    await expect(await canvas.findByRole('tooltip')).toBeVisible();
  },
};
// A page or setting the wiki doesn't have shows nothing
export const Unknown: Story = {
  render: () => ({ template: `<app-wiki-hint page="nowhere" />` }),
};
