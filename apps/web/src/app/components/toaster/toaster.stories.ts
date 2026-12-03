import { inject } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { storyApp } from '../../../stories/story-app';
import { ToastStore } from '../../core/toasts/toast.store';
import { Toaster } from './toaster';

const meta: Meta<Toaster> = {
  title: 'Components/Toaster',
  component: Toaster,
  parameters: { layout: 'fullscreen' },
};
export default meta;

type Story = StoryObj<Toaster>;

// The toasts leave after a few seconds; reload the story to see them again.
export const WithToasts: Story = {
  decorators: [
    storyApp({
      session: null,
      init: (): void => {
        const toasts = inject(ToastStore);
        toasts.success('Logged out.');
        toasts.error("Your settings couldn't be saved. Can't reach the server. Are you online?");
      },
    }),
  ],
};
export const Empty: Story = { decorators: [storyApp({ session: null })] };
