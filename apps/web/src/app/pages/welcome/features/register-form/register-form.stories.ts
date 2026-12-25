import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, userEvent, waitFor } from 'storybook/test';
import { onPaper } from '../../../../../stories/galaxy';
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
    await canvas.findByText('NewPlayer is free.');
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
    await canvas.findByText('Zytronik is taken. Is it you? Log in instead.');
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
    await expect(canvas.queryByText('Zytronik is free.')).toBeNull();
  },
};
