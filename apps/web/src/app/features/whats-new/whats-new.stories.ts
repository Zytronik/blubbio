import { APP_VERSION } from '@blubbio/shared';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, userEvent, waitFor } from 'storybook/test';
import { storyApp } from '../../../stories/story-app';
import { readText, writeText } from '../../core/storage/storage';
import { WhatsNew } from './whats-new';

const meta: Meta<WhatsNew> = {
  title: 'Features/Whats new',
  component: WhatsNew,
};
export default meta;

type Story = StoryObj<WhatsNew>;

export const AfterAnUpdate: Story = {
  decorators: [
    storyApp({
      session: null,
      init: (): void => writeText('blubbio.seenVersion', '0.0.0'),
    }),
  ],
  play: async ({ canvas }) => {
    await canvas.findByRole('dialog', { name: "What's new" });
    await userEvent.click(canvas.getByRole('button', { name: 'Got it!' }));
    await waitFor(() => expect(canvas.queryByRole('dialog')).toBeNull());
    await expect(readText('blubbio.seenVersion')).toBe(APP_VERSION);
  },
};

export const NothingNew: Story = {
  decorators: [
    storyApp({
      session: null,
      init: (): void => writeText('blubbio.seenVersion', APP_VERSION),
    }),
  ],
};
