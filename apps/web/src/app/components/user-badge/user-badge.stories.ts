import type { Meta, StoryObj } from '@storybook/angular-vite';
import { PROFILE } from '../../../stories/sample-data';
import { storyApp } from '../../../stories/story-app';
import { UserBadge } from './user-badge';

const meta: Meta<UserBadge> = {
  title: 'Components/User badge',
  component: UserBadge,
  parameters: { layout: 'fullscreen' },
};
export default meta;

type Story = StoryObj<UserBadge>;

export const Registered: Story = {
  decorators: [storyApp({ session: 'user', api: { 'GET profiles/Zytronik': PROFILE } })],
};
export const Guest: Story = { decorators: [storyApp({ session: 'guest' })] };
export const Admin: Story = {
  decorators: [storyApp({ session: 'admin', api: { 'GET profiles/Zytronik': PROFILE } })],
};
