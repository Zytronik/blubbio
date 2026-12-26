import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, userEvent, waitFor } from 'storybook/test';
import { ON_A_PHONE, linesOf, onPaper } from '../../../../../stories/galaxy';
import { ApiError, PENDING, storyApp } from '../../../../../stories/story-app';
import { RegisterForm } from './register-form';

const meta: Meta<RegisterForm> = {
  title: 'Pages/Welcome/Features/Register form',
  component: RegisterForm,
  decorators: onPaper,
};
export default meta;

type Story = StoryObj<RegisterForm>;

const NAME_FREE = { 'GET users/username-available': { available: true } };

export const Empty: Story = {
  decorators: [storyApp({ session: null, api: NAME_FREE })],
};

export const NameFree: Story = {
  decorators: [storyApp({ session: null, api: { ...NAME_FREE } })],
  play: async ({ canvas }) => {
    await userEvent.type(await canvas.findByLabelText('Username'), 'NewPlayer');
    await canvas.findByText('This name is free.');
  },
};

export const CheckingTheName: Story = {
  decorators: [storyApp({ session: null, api: { 'GET users/username-available': PENDING } })],
  play: async ({ canvas }) => {
    const name = await canvas.findByLabelText('Username');
    await userEvent.type(name, 'NewPlayer');
    await expect(name).toHaveAttribute('aria-busy', 'true');
  },
};

export const NameTaken: Story = {
  decorators: [
    storyApp({
      session: null,
      api: { 'GET users/username-available': { available: false } },
    }),
  ],
  play: async ({ canvas }) => {
    await userEvent.type(await canvas.findByLabelText('Username'), 'Zytronik');
    await userEvent.tab();
    await canvas.findByText('Taken. Log in instead?');
  },
};

export const FieldsWrong: Story = {
  decorators: [storyApp({ session: null, api: { ...NAME_FREE } })],
  play: async ({ canvas }) => {
    await userEvent.type(await canvas.findByLabelText('Username'), 'a b');
    await userEvent.type(canvas.getByLabelText('Email (optional)'), 'nowhere');
    await userEvent.type(canvas.getByLabelText('Password'), 'short');
    await userEvent.type(canvas.getByLabelText('Repeat password'), 'other');
    await userEvent.click(canvas.getByRole('button', { name: 'Register' }));
    await waitFor(() =>
      expect(canvas.getByLabelText('Repeat password')).toHaveAttribute('aria-invalid', 'true'),
    );
    for (const label of ['Username', 'Email (optional)', 'Password']) {
      await expect(canvas.getByLabelText(label)).toHaveAttribute('aria-invalid', 'true');
    }
  },
};

export const FieldsWrongOnAPhone: Story = {
  globals: ON_A_PHONE,
  decorators: [storyApp({ session: null, api: { ...NAME_FREE } })],
  play: async (context) => {
    const form = context.canvasElement.querySelector('form')!;
    const height = form.offsetHeight;
    await FieldsWrong.play!(context);
    for (const text of [
      '2–15 letters, digits, _ or -',
      'Not a valid email.',
      'Use 8–72 characters.',
      'Passwords differ.',
    ]) {
      await expect(linesOf(await context.canvas.findByText(text))).toBe(1);
    }
    await expect(form.offsetHeight).toBe(height);
  },
};

export const NameNotChecked: Story = {
  decorators: [
    storyApp({
      session: null,
      api: { 'GET users/username-available': new ApiError(500, 'Something went wrong.') },
    }),
  ],
  play: async ({ canvas }) => {
    const name = await canvas.findByLabelText('Username');
    await userEvent.type(name, 'Zytronik');
    await expect(name).toHaveAttribute('aria-busy', 'true');
    await waitFor(() => expect(name).not.toHaveAttribute('aria-busy'));
    await expect(canvas.queryByText('This name is free.')).toBeNull();
  },
};
