import type { Meta, StoryObj } from '@storybook/angular-vite';
import { storyApp } from '../../../stories/story-app';
import { writeText } from '../../core/storage/storage';
import { WhatsNew } from './whats-new';

const meta: Meta<WhatsNew> = {
  title: 'Features/Whats new',
  component: WhatsNew,
};
export default meta;

type Story = StoryObj<WhatsNew>;

// Opens when the patch notes have an entry for the current version.
export const AfterAnUpdate: Story = {
  decorators: [
    storyApp({
      session: null,
      init: (): void => writeText('blubbio.seenVersion', '0.0.0'),
    }),
  ],
};
