import type { Meta, StoryObj } from '@storybook/angular-vite';
import { css, cx } from 'styled-system/css';
import { expect, userEvent, waitFor } from 'storybook/test';
import { PLANET_COLORS } from '../../../../core/galaxy/galaxy-page';
import { ON_A_PHONE } from '../../../../../stories/galaxy';
import { RoomPages } from './room-pages';

const space = cx(PLANET_COLORS.rooms, css({ pos: 'relative', minH: 'screen', bg: 'bg.canvas' }));

const meta: Meta<RoomPages> = {
  title: 'Pages/Room listing/UI/Room pages',
  component: RoomPages,
  args: { pages: 3 },
  render: (args) => ({
    props: { ...args, space },
    template: `
      <div data-galaxy [class]="space">
        <app-room-pages [page]="page" [pages]="pages" (turned)="page = page + $event" />
      </div>
    `,
  }),
};
export default meta;

type Story = StoryObj<RoomPages>;

export const FirstPage: Story = {
  args: { page: 0 },
  play: async ({ canvas }) => {
    await canvas.findByRole('img', { name: 'Page 1 of 3' });
    await expect(canvas.getByRole('button', { name: 'More rooms' })).toBeInTheDocument();
    await expect(canvas.queryByRole('button', { name: 'Previous rooms' })).toBeNull();
  },
};
export const MiddlePage: Story = {
  args: { page: 1 },
  play: async ({ canvas }) => {
    await canvas.findByRole('img', { name: 'Page 2 of 3' });
    await expect(canvas.getAllByRole('button')).toHaveLength(2);
  },
};
export const LastPage: Story = {
  args: { page: 2 },
  play: async ({ canvas }) => {
    await canvas.findByRole('img', { name: 'Page 3 of 3' });
    await expect(canvas.queryByRole('button', { name: 'More rooms' })).toBeNull();
  },
};
export const OnAPhone: Story = { globals: ON_A_PHONE, args: { page: 1 } };
export const FocusStaysAtTheEnd: Story = {
  args: { page: 1 },
  play: async ({ canvas }) => {
    const more = await canvas.findByRole('button', { name: 'More rooms' });
    more.focus();
    await userEvent.keyboard('{Enter}');
    await canvas.findByRole('img', { name: 'Page 3 of 3' });
    await waitFor(() =>
      expect(canvas.getByRole('button', { name: 'Previous rooms' })).toHaveFocus(),
    );
  },
};
