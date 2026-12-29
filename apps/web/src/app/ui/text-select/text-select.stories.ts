import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, fireEvent, fn, userEvent } from 'storybook/test';
import { css, cx } from 'styled-system/css';
import { inBothGalaxyLooks, onPaper } from '../../../stories/galaxy';
import { PLANET_COLORS } from '../../core/galaxy/galaxy-page';
import { TextSelect } from './text-select';

const meta: Meta<TextSelect<string>> = {
  title: 'UI/Text select',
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
        css({
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'flex-start',
          bg: 'bg.canvas',
          p: 'section',
          minH: 'practiceBoard',
        }),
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
    const option = canvas.getByRole('option', { name: 'Global' });
    await expect(option).toHaveAttribute('aria-selected', 'true');
    await expect(option.getBoundingClientRect().left).toBeGreaterThan(0);
    const button = canvas.getByRole('combobox', { name: 'Players' });
    await expect(button.clientHeight).toBeLessThan(60);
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
export const EscapeOnlyClosesTheList: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('combobox', { name: 'Players' }));
    const leavePage = fn();
    document.addEventListener('keydown', leavePage);
    await userEvent.keyboard('{Escape}');
    document.removeEventListener('keydown', leavePage);
    await expect(leavePage).not.toHaveBeenCalled();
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
export const OnlyOneToChoose: Story = {
  args: { label: 'Season', options: [{ id: 'alpha', label: 'Alpha Stage' }], selected: 'alpha' },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('combobox', { name: 'Season' }));
    await expect(canvas.getAllByRole('option')).toHaveLength(1);
  },
};
export const OpenOnACard: Story = {
  decorators: onPaper,
  render: (args) => ({
    props: {
      ...args,
      space: cx(
        PLANET_COLORS.sprint,
        css({
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'flex-start',
          minH: 'practiceBoard',
        }),
      ),
    },
    template: `
      <div [class]="space">
        <app-text-select [label]="label" [options]="options" [(selected)]="selected" />
      </div>
    `,
  }),
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('combobox', { name: 'Players' }));
    await expect(canvas.getAllByRole('option')).toHaveLength(3);
  },
};
export const InTheGalaxy: Story = {
  render: (args) => ({
    props: args,
    template: inBothGalaxyLooks(`
      <app-text-select [label]="label" [options]="options" [selected]="selected" />
      <app-text-select [label]="label" [options]="options" [selected]="selected" [disabled]="true" />
      <app-text-select [label]="label" [options]="options" [selected]="selected" [pending]="true" />
    `),
  }),
};
export const Outlined: Story = {
  render: (args) => ({
    props: args,
    template: inBothGalaxyLooks(`
      <app-text-select [outlined]="true" [label]="label" [options]="options" [selected]="selected" />
      <app-text-select [outlined]="true" [label]="label" [options]="options" [selected]="selected" [disabled]="true" />
      <app-text-select [outlined]="true" [label]="label" [options]="options" [selected]="selected" [pending]="true" />
    `),
  }),
};
export const Disabled: Story = { args: { disabled: true } };
export const Pending: Story = { args: { pending: true } };
