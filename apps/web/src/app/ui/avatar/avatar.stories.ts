import type { Meta, StoryObj } from '@storybook/angular-vite';
import { css } from 'styled-system/css';
import { sampleImage } from '../../../stories/sample-image';
import { Avatar } from './avatar';

const meta: Meta<Avatar> = {
  title: 'UI/Avatar',
  component: Avatar,
  args: { url: sampleImage(96, 96, '#0ca789', '#812151'), size: 'sm' },
  render: (args) => ({
    props: args,
    template: `<app-avatar [url]="url" [size]="size" />`,
  }),
};
export default meta;

type Story = StoryObj<Avatar>;

export const Small: Story = {};
export const Badge: Story = { args: { size: 'badge' } };
export const Large: Story = { args: { size: 'md' } };
export const Planet: Story = {
  args: { size: 'planet' },
  render: (args) => ({
    props: { ...args, space: css({ w: 'avatar', h: 'avatar' }) },
    template: `<div [class]="space"><app-avatar [url]="url" [size]="size" /></div>`,
  }),
};
export const Default: Story = { args: { url: null } };
