import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, fireEvent, userEvent } from 'storybook/test';
import { css, cx } from 'styled-system/css';
import { PLANET_COLORS } from '../../../../core/galaxy/galaxy-page';
import { TextSelect } from './text-select';

const meta: Meta<TextSelect<string>> = {
  title: 'Pages/Survival/UI/Text select',
  component: TextSelect,
  args: {
    label: 'Players',
    options: [
      { id: 'me', label: 'Me' },
      { id: 'national', label: 'National (CH)' },
      { id: 'global', label: 'Global' },
    ],
    selected: 'global',
    disabled: false,
    pending: false,
  },
  render: (args) => ({
    props: {
      ...args,
      space: cx(
        PLANET_COLORS.survival,
        css({ bg: 'bg.canvas', p: 'section', minH: 'practiceBoard' }),
      ),
    },
    template: `
      <div data-galaxy [class]="space">
        <app-text-select
          [label]="label"
          [options]="options"
          [disabled]="disabled"
          [pending]="pending"
          [(selected)]="selected"
        />
      </div>
    `,
  }),
};
export default meta;

type Story = StoryObj<TextSelect<string>>;

export const Closed: Story = {};
export const Open: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('combobox', { name: 'Players' }));
    await expect(canvas.getByRole('option', { name: 'Global' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
  },
};
export const ClosedByItsOwnButton: Story = {
  play: async ({ canvas }) => {
    const select = canvas.getByRole('combobox', { name: 'Players' });
    await userEvent.click(select);
    const pressTakesTheFocus = await fireEvent.mouseDown(select);
    await expect(pressTakesTheFocus).toBe(false);
    await userEvent.click(select);
    await expect(canvas.queryByRole('listbox')).toBeNull();
  },
};
export const Choosing: Story = {
  play: async ({ canvas }) => {
    const select = canvas.getByRole('combobox', { name: 'Players' });
    await userEvent.click(select);
    await userEvent.click(canvas.getByRole('option', { name: 'Me' }));
    await expect(select).toHaveTextContent('Me');
    await expect(canvas.queryByRole('listbox')).toBeNull();
  },
};
export const ChoosingWithTheKeyboard: Story = {
  play: async ({ canvas }) => {
    const select = canvas.getByRole('combobox', { name: 'Players' });
    select.focus();
    await userEvent.keyboard('{ArrowDown}{ArrowUp}{Enter}');
    await expect(select).toHaveTextContent('National (CH)');
    await expect(canvas.queryByRole('listbox')).toBeNull();
  },
};
export const ClosedByClickingElsewhere: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('combobox', { name: 'Players' }));
    await userEvent.click(document.body);
    await expect(canvas.queryByRole('listbox')).toBeNull();
  },
};
export const OnlyOne: Story = { args: { options: [{ id: 'global', label: 'Alpha Stage' }] } };
export const Disabled: Story = { args: { disabled: true } };
export const Pending: Story = { args: { pending: true } };
