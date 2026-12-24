import { inject } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { ApiError, PENDING, storyApp } from '../../../stories/story-app';
import { LINUX_APP, OLD_MAC_APP, WINDOWS_APP, visitWith } from '../../../stories/desktop-app';
import { waitingForBrowser } from '../../core/auth/browser-passkey';
import { wait } from '../../core/time/timers';
import { ToastStore } from '../../core/toasts/toast.store';
import { WelcomePage } from './welcome-page';

const meta: Meta<WelcomePage> = {
  title: 'Pages/Welcome/Page',
  component: WelcomePage,
  parameters: { layout: 'fullscreen' },
};
export default meta;

type Story = StoryObj<WelcomePage>;

export const EnterUsername: Story = {
  decorators: [storyApp({ session: null, api: { 'POST auth/passkeys/options': PENDING } })],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByLabelText('Username')).toHaveAttribute(
      'autocomplete',
      'username webauthn',
    );
    await expect(
      canvas.getByRole('button', { name: 'Sign in with a passkey' }),
    ).toBeInTheDocument();
  },
};

const openedInBrowser: string[] = [];

function sendLink(detail: string): void {
  window.dispatchEvent(new CustomEvent('blubbio:link', { detail }));
}

function answerTo(challenge: string): string {
  const clientDataJSON = btoa(JSON.stringify({ challenge }));
  return `blubbio://passkey#${encodeURIComponent(JSON.stringify({ id: 'AQ', response: { clientDataJSON } }))}`;
}

export const MacDesktopApp: Story = {
  tags: ['!autodocs'],
  decorators: [
    storyApp({
      session: null,
      api: {
        'POST auth/passkeys/options': { token: 'token', options: { challenge: 'AQ-_' } },
        'POST auth/passkeys/login': PENDING,
      },
    }),
  ],
  beforeEach: (): (() => void) => {
    const { open } = window;
    openedInBrowser.length = 0;
    window.open = (url): null => {
      openedInBrowser.push(String(url));
      return null;
    };
    const leave = visitWith(`${OLD_MAC_APP} PasskeysInBrowser`);
    return (): void => {
      window.open = open;
      leave();
    };
  },
  play: async ({ canvas }) => {
    const signIn = await canvas.findByRole('button', { name: 'Sign in with a passkey' });
    signIn.click();
    signIn.click();
    await waitFor(() => expect(openedInBrowser).toEqual(['/app-passkey?challenge=AQ-_']));
    await canvas.findByRole('status');
    sendLink('blubbio://passkey#%7Bnonsense');
    sendLink(answerTo('an-older-tab'));
    await expect(waitingForBrowser()).toBe(true);
    sendLink(answerTo('AQ-_'));
    await waitFor(() => expect(signIn).toHaveAttribute('aria-busy', 'true'));
    await expect(canvas.queryByRole('status')).toBeNull();
  },
};

export const OldMacDesktopApp: Story = {
  tags: ['!autodocs'],
  decorators: [storyApp({ session: null })],
  beforeEach: () => visitWith(OLD_MAC_APP),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await canvas.findByRole('button', { name: 'Play as guest' });
    await expect(canvas.queryByRole('button', { name: 'Sign in with a passkey' })).toBeNull();
  },
};

export const LinuxDesktopApp: Story = {
  ...OldMacDesktopApp,
  beforeEach: () => visitWith(LINUX_APP),
};

const passkeyPrompts: CredentialRequestOptions[] = [];
const conditionalMediation = PublicKeyCredential.isConditionalMediationAvailable;

function pickAPasskeyOnce(): () => void {
  passkeyPrompts.length = 0;
  PublicKeyCredential.isConditionalMediationAvailable = (): Promise<boolean> =>
    Promise.resolve(true);
  const bytes = new Uint8Array([1]).buffer;
  const chosen = {
    id: 'AQ',
    rawId: bytes,
    type: 'public-key',
    response: { authenticatorData: bytes, clientDataJSON: bytes, signature: bytes },
    getClientExtensionResults: (): object => ({}),
  };
  navigator.credentials.get = (options): Promise<Credential | null> => {
    passkeyPrompts.push(options ?? {});
    return passkeyPrompts.length === 1
      ? Promise.resolve(chosen as unknown as Credential)
      : new Promise<never>(() => undefined);
  };
  return (): void => {
    PublicKeyCredential.isConditionalMediationAvailable = conditionalMediation;
    Reflect.deleteProperty(navigator.credentials, 'get');
  };
}

export const WindowsDesktopApp: Story = {
  tags: ['!autodocs'],
  beforeEach: (): (() => void) => {
    const restore = pickAPasskeyOnce();
    const leave = visitWith(WINDOWS_APP);
    return (): void => {
      leave();
      restore();
    };
  },
  decorators: [
    storyApp({
      session: null,
      api: {
        'POST auth/passkeys/options': { token: 'token', options: { challenge: 'AQ' } },
        'POST auth/passkeys/login': PENDING,
      },
    }),
  ],
  play: async ({ canvas }) => {
    const signIn = await canvas.findByRole('button', { name: 'Sign in with a passkey' });
    await wait(100);
    await expect(passkeyPrompts).toEqual([]);
    await userEvent.click(signIn);
    await waitFor(() => expect(passkeyPrompts).toHaveLength(1));
  },
};

export const PasskeyRefused: Story = {
  beforeEach: pickAPasskeyOnce,
  decorators: [
    storyApp({
      session: null,
      api: {
        'POST auth/passkeys/options': { token: 'token', options: { challenge: 'AQ' } },
        'POST auth/passkeys/login': new ApiError(
          401,
          "This passkey doesn't belong to an account here.",
        ),
      },
    }),
  ],
  play: async () => {
    await waitFor(() => expect(passkeyPrompts).toHaveLength(2));
    await expect(passkeyPrompts.map(({ mediation }) => mediation)).toEqual([
      'conditional',
      'conditional',
    ]);
  },
};

let toasts: InstanceType<typeof ToastStore> | null = null;

function closeThePrompt(): () => void {
  const restore = pickAPasskeyOnce();
  navigator.credentials.get = (options): Promise<never> => {
    passkeyPrompts.push(options ?? {});
    return Promise.reject(new DOMException('Closed.', 'NotAllowedError'));
  };
  return restore;
}

export const PasskeyPromptClosed: Story = {
  beforeEach: closeThePrompt,
  decorators: [
    storyApp({
      session: null,
      api: { 'POST auth/passkeys/options': { token: 'token', options: { challenge: 'AQ' } } },
      init: (): void => {
        toasts = inject(ToastStore);
      },
    }),
  ],
  play: async ({ canvas }) => {
    await waitFor(() => expect(passkeyPrompts).toHaveLength(1));
    await userEvent.click(canvas.getByRole('button', { name: 'Sign in with a passkey' }));
    await waitFor(() => expect(passkeyPrompts).toHaveLength(3));
    await wait(100);
    await expect(toasts?.toasts()).toEqual([]);
  },
};

export const PasskeysNotLoaded: Story = {
  beforeEach: pickAPasskeyOnce,
  decorators: [
    storyApp({
      session: null,
      api: { 'POST auth/passkeys/options': new ApiError(503, 'Back in a minute.') },
      init: (): void => {
        toasts = inject(ToastStore);
      },
    }),
  ],
  play: async () => {
    await waitFor(() =>
      expect(toasts?.toasts()).toMatchObject([
        { title: "Passkeys couldn't load", text: 'Back in a minute.' },
      ]),
    );
    await expect(passkeyPrompts).toEqual([]);
  },
};
