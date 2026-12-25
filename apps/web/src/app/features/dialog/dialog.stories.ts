import type { Meta, StoryObj } from '@storybook/angular-vite';
import { Dialog } from './dialog';

const meta: Meta<Dialog> = {
  title: 'Features/Dialog',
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
export const LongContent: Story = {
  render: (args) => ({
    props: { ...args, lines: Array.from({ length: 60 }, (_, line) => line + 1) },
    template: `
      <app-dialog [open]="open" [title]="title">
        @for (line of lines; track line) {
          <p>Line {{ line }}</p>
        }
      </app-dialog>
    `,
  }),
};
export const InTheGalaxy: Story = {
  render: (args) => ({
    props: args,
    template: `
      <div data-galaxy>
        <app-dialog [open]="open" [title]="title"><p>The content of the dialog.</p></app-dialog>
      </div>
    `,
  }),
};
