import type { Meta, StoryObj } from '@storybook/angular-vite';
import { css } from 'styled-system/css';
import { GALAXY_PAGE, ON_A_PHONE } from '../../../stories/galaxy';
import { SignalStation } from './signal-station';

const meta: Meta<SignalStation> = {
  title: 'Features/Signal station',
  component: SignalStation,
  parameters: GALAXY_PAGE,
  args: { open: true },
  render: (args) => ({
    props: {
      ...args,
      space: css({ display: 'grid', placeItems: 'center', minH: 'screen', bg: 'bg.canvas' }),
      place: css({ stageW: 160, stageH: 160 }) + (args.open ? '' : ' ' + css({ scale: '0.15' })),
    },
    template: `<div data-galaxy [class]="space"><div [class]="place"><app-signal-station [open]="open" /></div></div>`,
  }),
};
export default meta;

type Story = StoryObj<SignalStation>;

export const Open: Story = {};
export const OpenOnAPhone: Story = { globals: ON_A_PHONE };
export const FromAfar: Story = { args: { open: false } };
