import type { Meta, StoryObj } from '@storybook/angular-vite';
import { inBothGalaxyLooks } from '../../../stories/galaxy';
import { PlayBlocked } from './play-blocked';

const meta: Meta<PlayBlocked> = { title: 'UI/Play blocked', component: PlayBlocked };
export default meta;

type Story = StoryObj<PlayBlocked>;

export const SmallScreen: Story = { args: { blocker: 'small screen' } };
export const NoKeyboard: Story = { args: { blocker: 'no keyboard' } };
export const CanStillWatch: Story = { args: { blocker: 'small screen', canWatch: true } };
export const InTheGalaxy: Story = {
  args: { blocker: 'no keyboard' },
  render: (args) => ({
    props: args,
    template: inBothGalaxyLooks('<app-play-blocked [blocker]="blocker" />'),
  }),
};
