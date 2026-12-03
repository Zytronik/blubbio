import type { Meta, StoryObj } from '@storybook/angular-vite';
import { Dialog } from './dialog';

const meta: Meta<Dialog> = {
  title: 'Components/Dialog',
  component: Dialog,
  args: { open: true, title: "What's new" },
  render: (args) => ({
    props: args,
    template: `<app-dialog [open]="open" [title]="title"><p>The content of the dialog.</p></app-dialog>`,
  }),
};
export default meta;

type Story = StoryObj<Dialog>;

export const Open: Story = {};
