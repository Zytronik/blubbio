import type { Meta, StoryObj } from '@storybook/angular-vite';
import { css } from 'styled-system/css';
import { PassingTitle } from './passing-title';

const space = css({
  pos: 'relative',
  stageH: 300,
  '--planet': '{colors.mode.notifications}',
});

const meta: Meta<PassingTitle> = {
  title: 'UI/Passing title',
  component: PassingTitle,
  render: (args) => ({
    props: args,
    template: `<div data-galaxy class="${space}"><app-passing-title [overline]="overline" [name]="name" /></div>`,
  }),
};
export default meta;

export const Default: StoryObj<PassingTitle> = {
  args: { overline: 'Incoming signals', name: 'notifications' },
};
