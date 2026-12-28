import type { Meta, StoryObj } from '@storybook/angular-vite';
import { css } from 'styled-system/css';
import { VersusSign } from './versus-sign';

const meta: Meta<VersusSign> = {
  title: 'UI/Versus sign',
  component: VersusSign,
  render: () => ({
    props: { space: css({ display: 'grid', placeItems: 'center', p: 'section', bg: 'bg.canvas' }) },
    template: `<div data-galaxy [class]="space"><app-versus-sign /></div>`,
  }),
};
export default meta;

type Story = StoryObj<VersusSign>;

export const Default: Story = {};
