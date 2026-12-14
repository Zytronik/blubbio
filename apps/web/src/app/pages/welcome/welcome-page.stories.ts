import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, within } from 'storybook/test';
import { PENDING, storyApp } from '../../../stories/story-app';
import { WelcomePage } from './welcome-page';

const meta: Meta<WelcomePage> = {
  title: 'Pages/Welcome/Page',
  component: WelcomePage,
  decorators: [storyApp({ session: null, api: { 'POST auth/passkeys/options': PENDING } })],
  parameters: { layout: 'fullscreen' },
};
export default meta;

type Story = StoryObj<WelcomePage>;

export const EnterUsername: Story = {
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
