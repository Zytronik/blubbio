import type { Meta, StoryObj } from '@storybook/angular-vite';
import { PatchNoteView } from './patch-note';

const meta: Meta<PatchNoteView> = {
  title: 'Components/Patch note',
  component: PatchNoteView,
  args: {
    note: {
      version: '1.1.0',
      date: '2026-12-02',
      sections: [
        { title: 'New', entries: ['Play as a guest', 'Register with an optional email'] },
        { title: 'Fixed', entries: ['The leaderboard shows your rank again'] },
      ],
    },
  },
};
export default meta;

type Story = StoryObj<PatchNoteView>;

export const Release: Story = {};
export const OnlyFixes: Story = {
  args: {
    note: { version: '1.0.1', date: null, sections: [{ title: 'Fixed', entries: ['Typos'] }] },
  },
};
