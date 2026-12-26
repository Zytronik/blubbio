import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, spyOn, userEvent, waitFor, within } from 'storybook/test';
import { LINUX_APP, OLD_MAC_APP, WINDOWS_APP, visitWith } from '../../../../../stories/desktop-app';
import { onPaper } from '../../../../../stories/galaxy';
import { ApiError, PENDING, storyApp } from '../../../../../stories/story-app';
import { waitingForBrowser } from '../../../../core/auth/browser-passkey';
import { wait } from '../../../../core/time/timers';
import { LoginForm } from './login-form';

const meta: Meta<LoginForm> = {
  title: 'Pages/Welcome/Features/Login form',
  component: LoginForm,
  decorators: onPaper,
};
export default meta;

type Story = StoryObj<LoginForm>;

const PASSKEYS_WAIT = { 'POST auth/passkeys/options': PENDING };

export const Empty: Story = {
  decorators: [storyApp({ session: null, api: PASSKEYS_WAIT })],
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

function placeOf(element: HTMLElement): { top: number; height: number } {
  const card = element.closest<HTMLElement>('[data-paper]');
  return { top: element.offsetTop, height: card?.offsetHeight ?? 0 };
}

export const FieldsMissing: Story = {
  decorators: [storyApp({ session: null, api: PASSKEYS_WAIT })],
  play: async ({ canvas }) => {
    const button = await canvas.findByRole('button', { name: 'Log in' });
    const before = placeOf(button);
    await userEvent.click(button);
    await canvas.findByText('Enter your username.');
    await canvas.findByText('Enter your password.');
    await expect(placeOf(button)).toEqual(before);
  },
};

export const LoggingIn: Story = {
  args: { username: 'Zytronik' },
  decorators: [storyApp({ session: null, api: { ...PASSKEYS_WAIT, 'POST auth/login': PENDING } })],
  play: async ({ canvas }) => {
    await userEvent.type(await canvas.findByLabelText('Password'), 'not the password{Enter}');
    await expect(canvas.getByRole('button', { name: 'Log in' })).toHaveAttribute(
      'aria-busy',
      'true',
    );
    for (const button of canvas.getAllByRole('button')) await expect(button).toBeDisabled();
    await expect(canvas.getByLabelText('Username')).toHaveAttribute('readonly');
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

export const PasskeyAutofillNotSupported: Story = {
  tags: ['!autodocs'],
  decorators: [
    storyApp({
      session: null,
      api: { 'POST auth/passkeys/options': { token: 'token', options: { challenge: 'AQ-_' } } },
    }),
  ],
  beforeEach: (): void => {
    spyOn(PublicKeyCredential, 'isConditionalMediationAvailable').mockResolvedValue(true);
    spyOn(navigator.credentials, 'get').mockRejectedValue(
      new DOMException('Not supported at this time.', 'NotSupportedError'),
    );
  },
  play: async ({ canvas }) => {
    const { get } = navigator.credentials;
    await waitFor(() => expect(get).toHaveBeenCalledOnce());
    await wait(100);
    await expect(canvas.queryByText("The passkey didn't work")).toBeNull();
    await userEvent.click(canvas.getByRole('button', { name: 'Sign in with a passkey' }));
    await canvas.findByText("The passkey didn't work");
  },
};

export const OldMacDesktopApp: Story = {
  tags: ['!autodocs'],
  decorators: [storyApp({ session: null, api: PASSKEYS_WAIT })],
  beforeEach: () => visitWith(OLD_MAC_APP),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await canvas.findByRole('button', { name: 'Log in' });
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
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('alert')).toHaveTextContent(
      "This passkey doesn't belong to an account here.",
    );
    await waitFor(() => expect(passkeyPrompts).toHaveLength(2));
    await expect(passkeyPrompts.map(({ mediation }) => mediation)).toEqual([
      'conditional',
      'conditional',
    ]);
  },
};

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
    }),
  ],
  play: async ({ canvas }) => {
    await waitFor(() => expect(passkeyPrompts).toHaveLength(1));
    await userEvent.click(canvas.getByRole('button', { name: 'Sign in with a passkey' }));
    await waitFor(() => expect(passkeyPrompts).toHaveLength(3));
    await wait(100);
    await expect(canvas.queryByRole('alert')).toBeNull();
  },
};

export const PasskeysNotLoaded: Story = {
  beforeEach: pickAPasskeyOnce,
  decorators: [
    storyApp({
      session: null,
      api: { 'POST auth/passkeys/options': new ApiError(503, 'Back in a minute.') },
    }),
  ],
  play: async ({ canvas }) => {
    const signIn = await canvas.findByRole('button', { name: 'Sign in with a passkey' });
    await wait(100);
    await expect(canvas.queryByRole('alert')).toBeNull();
    await userEvent.click(signIn);
    const problem = await canvas.findByRole('alert');
    await expect(problem).toHaveTextContent("Passkeys couldn't load");
    await expect(problem).toHaveTextContent('Back in a minute.');
    await expect(passkeyPrompts).toEqual([]);
  },
};
