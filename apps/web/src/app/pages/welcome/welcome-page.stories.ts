import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { ApiError, PENDING, storyApp } from '../../../stories/story-app';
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

const OLD_MAC_APP =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) blubb.io/1.38.0 Electron/45.8.2';

function visitWith(userAgent: string): () => void {
  Object.defineProperty(navigator, 'userAgent', { value: userAgent, configurable: true });
  return (): void => void Reflect.deleteProperty(navigator, 'userAgent');
}

const openedInBrowser: string[] = [];

function sendLink(detail: string): void {
  window.dispatchEvent(new CustomEvent('blubbio:link', { detail }));
}

export const MacDesktopApp: Story = {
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
    await userEvent.click(signIn);
    await waitFor(() => expect(openedInBrowser).toEqual(['/app-passkey?challenge=AQ-_']));
    await canvas.findByRole('status');
    sendLink('blubbio://passkey#%7Bnonsense');
    await expect(signIn).not.toHaveAttribute('aria-busy', 'true');
    sendLink(`blubbio://passkey#${encodeURIComponent(JSON.stringify({ id: 'AQ', response: {} }))}`);
    await waitFor(() => expect(signIn).toHaveAttribute('aria-busy', 'true'));
    await expect(canvas.queryByRole('status')).toBeNull();
  },
};

export const OldMacDesktopApp: Story = {
  decorators: [storyApp({ session: null })],
  beforeEach: () => visitWith(OLD_MAC_APP),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await canvas.findByRole('button', { name: 'Play as guest' });
    await expect(canvas.queryByRole('button', { name: 'Sign in with a passkey' })).toBeNull();
  },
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
