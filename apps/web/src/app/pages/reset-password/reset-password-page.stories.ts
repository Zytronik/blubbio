import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, userEvent, type within } from 'storybook/test';
import { ApiError, PENDING, storyApp } from '../../../stories/story-app';
import { withToaster } from '../../../stories/toaster';
import { ResetPasswordPage } from './reset-password-page';

const meta: Meta<ResetPasswordPage> = {
  title: 'Pages/Reset password/Page',
  component: ResetPasswordPage,
  parameters: { layout: 'fullscreen' },
  args: { token: 'story-token' },
  decorators: withToaster,
};
export default meta;

type Story = StoryObj<ResetPasswordPage>;

const VALID = { 'POST auth/password-reset/check': { username: 'Zytronik' } };

async function save(
  canvas: ReturnType<typeof within>,
  password: string,
  repeat: string,
): Promise<HTMLElement> {
  await userEvent.type(await canvas.findByLabelText('New password'), password);
  await userEvent.type(canvas.getByLabelText('Repeat new password'), repeat);
  const button = canvas.getByRole('button', { name: 'Save password' });
  await userEvent.click(button);
  return button;
}

export const Checking: Story = {
  decorators: [storyApp({ session: null, api: { 'POST auth/password-reset/check': PENDING } })],
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByRole('status', { name: 'Checking your link' }),
    ).toBeInTheDocument();
  },
};
export const ValidLink: Story = { decorators: [storyApp({ session: null, api: VALID })] };
export const FieldsWrong: Story = {
  decorators: [storyApp({ session: null, api: VALID })],
  play: async ({ canvas }) => {
    await save(canvas, 'short', 'other');
    await expect(canvas.getByLabelText('New password')).toBeInvalid();
    await expect(canvas.getByLabelText('Repeat new password')).toBeInvalid();
  },
};
export const Saving: Story = {
  decorators: [storyApp({ session: null, api: { ...VALID, 'POST auth/password-reset': PENDING } })],
  play: async ({ canvas }) => {
    const button = await save(canvas, 'story-password', 'story-password');
    await expect(button).toHaveAttribute('aria-busy', 'true');
  },
};
export const SaveRefused: Story = {
  decorators: [
    storyApp({
      session: null,
      api: {
        ...VALID,
        'POST auth/password-reset': new ApiError(400, 'This reset link has expired.'),
      },
    }),
  ],
  play: async ({ canvas }) => {
    await save(canvas, 'story-password', 'story-password');
    await expect(await canvas.findByText("Your password wasn't changed")).toBeInTheDocument();
  },
};
export const ExpiredLink: Story = {
  decorators: [
    storyApp({
      session: null,
      api: {
        'POST auth/password-reset/check': new ApiError(400, 'This reset link has expired.'),
      },
    }),
  ],
};
export const NoToken: Story = {
  args: { token: undefined },
  decorators: [storyApp({ session: null })],
};
