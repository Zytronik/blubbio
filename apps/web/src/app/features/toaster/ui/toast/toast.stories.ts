import type { Meta, StoryObj } from '@storybook/angular-vite';
import { ToastMessage } from './toast';

const meta: Meta<ToastMessage> = {
  title: 'Features/Toaster/UI/Toast',
  component: ToastMessage,
  args: { toast: { id: 1, status: 'success', text: 'Password changed. Log in with the new one.' } },
};
export default meta;

type Story = StoryObj<ToastMessage>;

export const Success: Story = {};
export const Failure: Story = {
  args: { toast: { id: 2, status: 'error', text: 'Wrong username or password.' } },
};
