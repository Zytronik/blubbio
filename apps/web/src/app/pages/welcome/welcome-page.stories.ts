import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, waitFor, within } from 'storybook/test';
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

export const MacDesktopApp: Story = {
  decorators: [storyApp({ session: null })],
  beforeEach: (): (() => void) => {
    Object.defineProperty(navigator, 'userAgent', {
      value: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) blubb.io/1.38.0 Electron/45.8.2',
      configurable: true,
    });
    return (): void => void Reflect.deleteProperty(navigator, 'userAgent');
  },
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
