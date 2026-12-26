import type { Meta, StoryObj } from '@storybook/angular-vite';
import { css } from 'styled-system/css';
import { Ball } from './ball';

const meta: Meta<Ball> = {
  title: 'UI/Ball',
  component: Ball,
  render: () => ({
    props: { styles: css({ stageW: 120, stageH: 120, color: 'moon.channel' }) },
    template: `<div [class]="styles"><app-ball /></div>`,
  }),
};
export default meta;

type Story = StoryObj<Ball>;

export const Plain: Story = {};
export const UnderText: Story = {
  render: () => ({
    props: { styles: css({ stageW: 120, stageH: 120, color: 'medal.gold' }) },
    template: `<div [class]="styles"><app-ball underText /></div>`,
  }),
};
export const WithADrawing: Story = {
  render: () => ({
    props: {
      styles: css({ stageW: 120, stageH: 120, color: 'mode.config' }),
      mark: css({ fill: 'sky.mark' }),
    },
    template: `
      <div [class]="styles">
        <app-ball><svg:circle cx="68" cy="65" r="13" [attr.class]="mark" /></app-ball>
      </div>
    `,
  }),
};
