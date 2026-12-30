import type { Meta, StoryObj } from '@storybook/angular-vite';
import { inBothGalaxyLooks } from '../../../stories/galaxy';
import { AdminBadge } from './admin-badge';

const meta: Meta<AdminBadge> = {
  title: 'UI/Admin badge',
  component: AdminBadge,
  render: () => ({ template: inBothGalaxyLooks(`<app-admin-badge />`) }),
};
export default meta;

type Story = StoryObj<AdminBadge>;

export const Default: Story = {};
