import type { Meta, StoryObj } from '@storybook/angular-vite';
import { sampleImage } from '../../../stories/sample-image';
import { Avatar } from './avatar';

const meta: Meta<Avatar> = {
  title: 'Components/Avatar',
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
export const Large: Story = { args: { size: 'md' } };
// Players without a picture of their own
export const Default: Story = { args: { url: null } };
