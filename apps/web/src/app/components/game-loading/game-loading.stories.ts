import type { Meta, StoryObj } from '@storybook/angular-vite';
import { GameLoading } from './game-loading';

const meta: Meta<GameLoading> = {
  title: 'Components/Game loading',
  component: GameLoading,
  parameters: { layout: 'fullscreen' },
  render: (args) => ({
    props: args,
    template: `<div style="position: relative; height: 100vh"><app-game-loading [failed]="failed" /></div>`,
  }),
};
export default meta;

type Story = StoryObj<GameLoading>;

export const Loading: Story = {};
export const Failed: Story = { args: { failed: true } };
