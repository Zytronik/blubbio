import { signal } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, userEvent, waitFor } from 'storybook/test';
import { dialogOpen } from '../../core/navigation/back-key';
import { Dialog } from './dialog';

const meta: Meta<Dialog> = {
  title: 'Features/Dialog',
  component: Dialog,
  args: { title: "What's new" },
  render: (args) => ({
    props: args,
    template: `<app-dialog [title]="title"><p>The content of the dialog.</p></app-dialog>`,
  }),
};
export default meta;

type Story = StoryObj<Dialog>;

const asked = signal<string | null>(null);
const saving = signal(false);

const openedFromAButton: Partial<Story> = {
  beforeEach: () => {
    asked.set(null);
    saving.set(false);
  },
  render: (args) => ({
    props: { ...args, asked, saving },
    template: `
      <button (click)="asked.set('Really?')">Ask</button>
      <button>Behind</button>
      @if (asked(); as question) {
        <app-dialog [title]="title" (closed)="asked.set(null)">
          <p>{{ question }}</p>
          <button [disabled]="saving()">Yes</button>
        </app-dialog>
      }
    `,
  }),
};

export const Open: Story = {};
export const LongContent: Story = {
  render: (args) => ({
    props: { ...args, lines: Array.from({ length: 60 }, (_, line) => line + 1) },
    template: `
      <app-dialog [title]="title">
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
        <app-dialog [title]="title"><p>The content of the dialog.</p></app-dialog>
      </div>
    `,
  }),
};
export const Wide: Story = {
  args: { wide: true },
  render: (args) => ({
    props: args,
    template: `
      <app-dialog [title]="title" [wide]="wide">
        <p>The content of the dialog.</p>
      </app-dialog>
    `,
  }),
};
export const FadesOutWithItsText: Story = {
  beforeEach: () => asked.set('Really?'),
  render: (args) => ({
    props: { ...args, asked },
    template: `
      @if (asked(); as question) {
        <app-dialog [title]="title" (closed)="asked.set(null)"><p>{{ question }}</p></app-dialog>
      }
    `,
  }),
  play: async ({ canvas, canvasElement }) => {
    const text = await canvas.findByText('Really?');
    const backdrop = canvasElement.querySelector('app-dialog')!;
    await waitFor(() => expect(getComputedStyle(backdrop).opacity).toBe('1'));
    await userEvent.keyboard('{Escape}');
    await waitFor(() => {
      const opacity = Number(getComputedStyle(backdrop).opacity);
      return expect(opacity > 0 && opacity < 0.9).toBe(true);
    });
    await expect(text).toHaveTextContent('Really?');
    await expect(dialogOpen()).toBe(false);
    await waitFor(() => expect(backdrop).not.toBeInTheDocument());
  },
};
export const HoldsTheFocus: Story = {
  ...openedFromAButton,
  play: async ({ canvas }) => {
    const ask = canvas.getByRole('button', { name: 'Ask' });
    await userEvent.click(ask);
    const dialog = await canvas.findByRole('dialog');
    await waitFor(() => expect(dialog).toHaveFocus());
    await userEvent.tab();
    await expect(canvas.getByRole('button', { name: 'Close' })).toHaveFocus();
    await userEvent.tab();
    await expect(canvas.getByRole('button', { name: 'Yes' })).toHaveFocus();
    canvas.getByRole('button', { name: 'Behind' }).focus();
    await expect(dialog).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(ask).toHaveFocus());
  },
};
export const ReturnsTheFocusAfterSaving: Story = {
  ...openedFromAButton,
  play: async ({ canvas }) => {
    const ask = canvas.getByRole('button', { name: 'Ask' });
    await userEvent.click(ask);
    const yes = await canvas.findByRole('button', { name: 'Yes' });
    await waitFor(() => expect(canvas.getByRole('dialog')).toHaveFocus());
    yes.focus();
    saving.set(true);
    await waitFor(() => expect(document.body).toHaveFocus());
    asked.set(null);
    await waitFor(() => expect(ask).toHaveFocus());
  },
};
export const ClosesOnlyWhenPressedBeside: Story = {
  ...openedFromAButton,
  play: async ({ canvas, canvasElement }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Ask' }));
    const dialog = await canvas.findByRole('dialog');
    const beside = canvasElement.querySelector('app-dialog')!;
    await userEvent.pointer([
      { keys: '[MouseLeft>]', target: canvas.getByText('Really?') },
      { target: beside },
      { keys: '[/MouseLeft]', target: beside },
    ]);
    await expect(asked()).toBe('Really?');
    await userEvent.click(beside);
    await expect(asked()).toBeNull();
    await waitFor(() => expect(dialog).not.toBeInTheDocument());
  },
};
