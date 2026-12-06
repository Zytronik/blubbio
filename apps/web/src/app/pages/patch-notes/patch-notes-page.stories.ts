import type { Meta, StoryObj } from '@storybook/angular-vite';
import { storyApp } from '../../../stories/story-app';
import { PatchNotesPage } from './patch-notes-page';

const meta: Meta<PatchNotesPage> = {
  title: 'Pages/Patch notes/Page',
  component: PatchNotesPage,
  decorators: [storyApp({ session: null })],
  parameters: { layout: 'fullscreen' },
};
export default meta;

type Story = StoryObj<PatchNotesPage>;

export const AllNotes: Story = {};
