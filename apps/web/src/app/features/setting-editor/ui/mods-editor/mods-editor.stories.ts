import type { Meta, StoryObj } from '@storybook/angular-vite';
import { DEFAULT_MODS, SPRINT_SETTINGS } from '@blubbio/game';
import { ModsEditor } from './mods-editor';

const meta: Meta<ModsEditor> = {
  title: 'Features/Setting editor/UI/Mods editor',
  component: ModsEditor,
  args: { mods: DEFAULT_MODS, labelledBy: 'mods' },
  render: (args) => ({
    props: args,
    template: `<app-mods-editor [mods]="mods" [labelledBy]="labelledBy" />`,
  }),
};
export default meta;

type Story = StoryObj<ModsEditor>;

export const AllOffered: Story = {};
// Sprint and versus offer none.
export const NoneOffered: Story = { args: { mods: SPRINT_SETTINGS.mods } };
