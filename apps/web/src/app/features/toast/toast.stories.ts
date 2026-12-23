import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect } from 'storybook/test';
import type { Toast } from '../../core/toasts/toast.store';
import { ToastMessage } from './toast';

const meta: Meta<ToastMessage> = {
  title: 'Features/Toast',
  component: ToastMessage,
};
export default meta;

type Story = StoryObj<ToastMessage>;

const PASSWORD_CHANGED: Toast = {
  id: 1,
  status: 'success',
  icon: 'check',
  title: 'Password changed',
  text: 'Log in with your new one.',
};

function middle(element: Element | null): number {
  const { top, height } = element?.getBoundingClientRect() ?? new DOMRect();
  return top + height / 2;
}

const iconIsCentred: Story['play'] = async ({ canvas, canvasElement }) => {
  const toast = await canvas.findByRole('status');
  await expect(middle(canvasElement.querySelector('svg'))).toBeCloseTo(middle(toast), 0);
};

export const Success: Story = { args: { toast: PASSWORD_CHANGED }, play: iconIsCentred };
export const Failure: Story = {
  args: {
    toast: {
      id: 2,
      status: 'error',
      icon: 'alert',
      title: "You couldn't be logged in",
      text: 'Wrong username or password.',
    },
  },
};
export const Game: Story = {
  args: {
    toast: {
      ...PASSWORD_CHANGED,
      icon: 'game',
      title: 'Ranked match found!',
      text: 'Your match is about to start.',
    },
  },
};
export const Link: Story = {
  args: {
    toast: {
      ...PASSWORD_CHANGED,
      icon: 'link',
      title: 'Link copied',
      text: 'Send it to who should join.',
    },
  },
};
export const Person: Story = {
  args: {
    toast: {
      ...PASSWORD_CHANGED,
      icon: 'person',
      title: 'Ben wants to be your friend',
      text: 'Answer in your notifications.',
    },
  },
};
export const LongMessage: Story = {
  args: {
    toast: {
      ...PASSWORD_CHANGED,
      icon: 'message',
      title: 'Season 2 is coming',
      text: 'It starts on Friday at 18:00. Your rating is reset, your replays stay, and everyone who finished in the top 100 keeps their rank badge.',
    },
  },
  play: iconIsCentred,
};
