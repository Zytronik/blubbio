import { inject } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, userEvent, waitFor } from 'storybook/test';
import { storyApp } from '../../../stories/story-app';
import { ToastStore } from '../../core/toasts/toast.store';
import { AppPasskeyPage } from './app-passkey-page';

const opened: string[] = [];

function answerPasskeys(answer: () => Promise<Credential | null>): () => void {
  const { open } = window;
  opened.length = 0;
  window.open = (url): null => {
    opened.push(String(url));
    return null;
  };
  navigator.credentials.get = answer;
  return (): void => {
    window.open = open;
    Reflect.deleteProperty(navigator.credentials, 'get');
  };
}

const bytes = new Uint8Array([1]).buffer;
const CHOSEN = {
  id: 'AQ',
  rawId: bytes,
  type: 'public-key',
  response: { authenticatorData: bytes, clientDataJSON: bytes, signature: bytes },
  getClientExtensionResults: (): object => ({}),
} as unknown as Credential;

const meta: Meta<AppPasskeyPage> = {
  title: 'Pages/App passkey/Page',
  component: AppPasskeyPage,
  decorators: [storyApp({ session: null })],
  parameters: { layout: 'fullscreen' },
  args: { challenge: 'AQ' },
};
export default meta;

type Story = StoryObj<AppPasskeyPage>;

export const Ready: Story = {};

export const Asking: Story = {
  beforeEach: () => answerPasskeys(() => new Promise<never>(() => undefined)),
  play: async ({ canvas }) => {
    const use = await canvas.findByRole('button', { name: 'Use my passkey' });
    await userEvent.click(use);
    await expect(use).toHaveAttribute('aria-busy', 'true');
  },
};

export const BackToTheApp: Story = {
  beforeEach: () => answerPasskeys(() => Promise.resolve(CHOSEN)),
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'Use my passkey' }));
    const back = await canvas.findByRole('link', { name: 'Open the app' });
    await waitFor(() => expect(opened).toHaveLength(1));
    await expect(opened[0]).toMatch(/^blubbio:\/\/passkey#%7B%22id%22%3A%22AQ%22/);
    await expect(back).toHaveAttribute('href', opened[0]);
  },
};

let toasts: InstanceType<typeof ToastStore> | null = null;

const refusing =
  (name: string): Story['beforeEach'] =>
  () =>
    answerPasskeys(() => Promise.reject(new DOMException('No answer.', name)));

const listening = storyApp({
  session: null,
  init: (): void => {
    toasts = inject(ToastStore);
  },
});

export const PromptClosed: Story = {
  beforeEach: refusing('NotAllowedError'),
  decorators: [listening],
  play: async ({ canvas }) => {
    const use = await canvas.findByRole('button', { name: 'Use my passkey' });
    await userEvent.click(use);
    await waitFor(() => expect(use).not.toHaveAttribute('aria-busy'));
    await expect(toasts?.toasts()).toEqual([]);
  },
};

export const Failed: Story = {
  beforeEach: refusing('UnknownError'),
  decorators: [listening],
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'Use my passkey' }));
    await waitFor(() =>
      expect(toasts?.toasts()).toMatchObject([{ title: "The passkey didn't work" }]),
    );
  },
};

export const WithoutTheApp: Story = { args: { challenge: undefined } };
