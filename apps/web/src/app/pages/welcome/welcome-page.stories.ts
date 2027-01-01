import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { ApiError, PENDING, storyApp } from '../../../stories/story-app';
import {
  GALAXY_PAGE,
  ON_A_PHONE,
  ON_A_PHONE_SIDEWAYS,
  ON_A_TABLET,
  ON_A_TABLET_SIDEWAYS,
  inTheGalaxy,
} from '../../../stories/galaxy';
import { WelcomePage } from './welcome-page';

const meta: Meta<WelcomePage> = {
  title: 'Pages/Welcome/Page',
  component: WelcomePage,
  parameters: GALAXY_PAGE,
  decorators: inTheGalaxy,
};
export default meta;

type Story = StoryObj<WelcomePage>;

const PASSKEYS_WAIT = { 'POST auth/passkeys/options': PENDING };

export const LogIn: Story = {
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

type Canvas = ReturnType<typeof within>;

async function logIn(canvas: Canvas): Promise<void> {
  await userEvent.type(await canvas.findByLabelText('Username'), 'Zytronik');
  await userEvent.type(canvas.getByLabelText('Password'), 'not the password');
  await userEvent.click(canvas.getByRole('button', { name: 'Log in' }));
}

function placeOf(element: HTMLElement): { top: number; height: number } {
  const card = element.closest<HTMLElement>('[data-paper]');
  return { top: element.offsetTop, height: card?.offsetHeight ?? 0 };
}

async function fillRegister(canvas: Canvas): Promise<void> {
  await userEvent.type(await canvas.findByLabelText('Username'), 'NewPlayer');
  await userEvent.type(canvas.getByLabelText('Password'), 'a long password');
  await userEvent.type(canvas.getByLabelText('Repeat password'), 'a long password');
}

async function expectAllDisabledBut(canvas: Canvas, name: string): Promise<void> {
  const pressed = canvas.getByRole('button', { name });
  await expect(pressed).toHaveAttribute('aria-busy', 'true');
  for (const control of [...canvas.getAllByRole('button'), ...canvas.getAllByRole('tab')]) {
    await expect(control).toBeDisabled();
    if (control !== pressed) await expect(control).not.toHaveAttribute('aria-busy');
  }
  await expect(canvas.getByLabelText('Username')).toHaveAttribute('readonly');
}

export const LoggingIn: Story = {
  decorators: [storyApp({ session: null, api: { ...PASSKEYS_WAIT, 'POST auth/login': PENDING } })],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await logIn(canvas);
    await expectAllDisabledBut(canvas, 'Log in');
  },
};

export const LogInRefused: Story = {
  decorators: [
    storyApp({
      session: null,
      api: {
        ...PASSKEYS_WAIT,
        'POST auth/login': new ApiError(401, 'Wrong username or password.'),
      },
    }),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const username = await canvas.findByLabelText('Username');
    const before = placeOf(username);
    await logIn(canvas);
    await expect(await canvas.findByRole('alert')).toHaveTextContent('Wrong username or password.');
    await expect(placeOf(username)).toEqual(before);
  },
};

export const ForgotPassword: Story = {
  decorators: [storyApp({ session: null, api: PASSKEYS_WAIT })],
  play: async ({ canvas }) => {
    const forgot = await canvas.findByRole('button', { name: 'Forgot your password?' });
    forgot.focus();
    await userEvent.keyboard('{Enter}');
    await canvas.findByRole('heading', { name: 'Forgot your password?' });
    await expect(forgot.closest('[inert]')).not.toBeNull();
    await userEvent.tab();
    await expect(canvas.getByRole('link', { name: /@/ })).toHaveFocus();
    await userEvent.click(canvas.getByRole('button', { name: 'Back' }));
    await canvas.findByRole('button', { name: 'Log in' });
    await waitFor(() => expect(canvas.queryByRole('button', { name: 'Back' })).toBeNull());
    await userEvent.click(canvas.getByRole('button', { name: 'Forgot your password?' }));
    await canvas.findByRole('heading', { name: 'Forgot your password?' });
    await userEvent.click(canvas.getByRole('tab', { name: 'Log in' }));
    await canvas.findByRole('heading', { name: 'Welcome!' });
    await userEvent.click(canvas.getByRole('button', { name: 'Forgot your password?' }));
    await waitFor(() => expect(canvas.queryByLabelText('Username')).toBeNull());
  },
};

const NAME_FREE = { 'GET users/username-available': { available: true } };

export const Register: Story = {
  args: { start: 'register' },
  decorators: [storyApp({ session: null, api: { ...PASSKEYS_WAIT, ...NAME_FREE } })],
  play: async ({ canvas }) => {
    await userEvent.type(await canvas.findByLabelText('Username'), 'NewPlayer');
    await canvas.findByText('This name is free.');
  },
};

export const SwitchedWithAName: Story = {
  decorators: [storyApp({ session: null, api: { ...PASSKEYS_WAIT, ...NAME_FREE } })],
  play: async ({ canvas }) => {
    const name = await canvas.findByLabelText('Username');
    await userEvent.type(name, 'NewPlayer');
    await userEvent.click(canvas.getByRole('tab', { name: 'Register' }));
    await canvas.findByText('This name is free.');
    await waitFor(() => expect(canvas.getAllByLabelText('Username')).toHaveLength(1));
    const kept = canvas.getByLabelText('Username');
    await expect(kept).toHaveValue('NewPlayer');
    await expect(kept).not.toHaveAttribute('aria-busy');
  },
};

export const SwitchedBeforeTheAnswer: Story = {
  decorators: [
    storyApp({ session: null, api: { ...PASSKEYS_WAIT, 'GET users/username-available': PENDING } }),
  ],
  play: async ({ canvas }) => {
    const name = await canvas.findByLabelText('Username');
    await userEvent.type(name, 'NewPlayer');
    await userEvent.click(canvas.getByRole('tab', { name: 'Register' }));
    await canvas.findByLabelText('Repeat password');
    await waitFor(() => expect(canvas.getAllByLabelText('Username')).toHaveLength(1));
    await expect(canvas.getByLabelText('Username')).not.toHaveAttribute('aria-busy');
  },
};

export const Registering: Story = {
  args: { start: 'register' },
  decorators: [
    storyApp({
      session: null,
      api: {
        ...PASSKEYS_WAIT,
        'GET users/username-available': PENDING,
        'POST auth/register': PENDING,
      },
    }),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await fillRegister(canvas);
    const button = canvas.getByRole('button', { name: 'Register' });
    await userEvent.click(button);
    await expect(button).toBeDisabled();
    await expectAllDisabledBut(canvas, 'Register');
  },
};

export const RegisterRefused: Story = {
  args: { start: 'register' },
  decorators: [
    storyApp({
      session: null,
      api: {
        ...PASSKEYS_WAIT,
        ...NAME_FREE,
        'POST auth/register': new ApiError(429, 'Too many tries. Wait a minute.'),
      },
    }),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await fillRegister(canvas);
    await userEvent.click(canvas.getByRole('button', { name: 'Register' }));
    await expect(await canvas.findByRole('alert')).toHaveTextContent('Too many tries.');
  },
};

export const EnteringAsGuest: Story = {
  decorators: [storyApp({ session: null, api: { ...PASSKEYS_WAIT, 'POST auth/guest': PENDING } })],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: 'Play as guest' }));
    await expectAllDisabledBut(canvas, 'Play as guest');
    await expect(canvas.queryByText('Enter your username.')).toBeNull();
  },
};

export const GuestRefused: Story = {
  decorators: [
    storyApp({
      session: null,
      api: { ...PASSKEYS_WAIT, 'POST auth/guest': new ApiError(503, 'The server is starting.') },
    }),
  ],
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'Play as guest' }));
    await expect(await canvas.findByRole('alert')).toHaveTextContent('The server is starting.');
  },
};

export const OnAPhone: Story = {
  globals: ON_A_PHONE,
  decorators: [storyApp({ session: null, api: PASSKEYS_WAIT })],
  play: async ({ canvas }) => {
    const heightOf = (name: string): number => canvas.getByRole('button', { name }).offsetHeight;
    await expect(heightOf('Sign in with a passkey')).toBe(heightOf('Log in'));
  },
};
export const OnAPhoneSideways: Story = {
  globals: ON_A_PHONE_SIDEWAYS,
  decorators: [storyApp({ session: null, api: PASSKEYS_WAIT })],
  play: async ({ canvasElement }) => {
    const name = canvasElement.querySelector('app-home-galaxy text')!.parentElement!;
    await expect(getComputedStyle(name).opacity).toBe('0');
  },
};
export const OnATablet: Story = {
  globals: ON_A_TABLET,
  decorators: [storyApp({ session: null, api: PASSKEYS_WAIT })],
};
export const OnATabletSideways: Story = {
  globals: ON_A_TABLET_SIDEWAYS,
  decorators: [storyApp({ session: null, api: PASSKEYS_WAIT })],
};
