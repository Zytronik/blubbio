import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, userEvent } from 'storybook/test';
import { ApiError, PENDING, storyApp } from '../../../stories/story-app';
import { Toaster } from '../../features/toaster/toaster';
import { AdminMessagesPage } from './admin-messages-page';

const meta: Meta<AdminMessagesPage> = {
  title: 'Pages/Admin messages/Page',
  component: AdminMessagesPage,
  parameters: { layout: 'fullscreen' },
  render: (args) => ({
    props: args,
    moduleMetadata: { imports: [Toaster] },
    template: '<app-admin-messages-page [to]="to" /><app-toaster />',
  }),
};
export default meta;

type Story = StoryObj<AdminMessagesPage>;

const answering = (answer: unknown): Story['decorators'] => [
  storyApp({ session: 'admin', api: { 'POST admin/messages': answer } }),
];

export const ToOnePlayer: Story = {
  decorators: answering({}),
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'Send' }));
    await canvas.findByText('Who is it for?');
    await canvas.findByText('Write a title first.');
    await canvas.findByText('Write a message first.');
    await userEvent.type(canvas.getByLabelText('Username'), 'popcorn');
    await userEvent.type(canvas.getByLabelText('Title'), 'Well played');
    await userEvent.type(canvas.getByLabelText('Message'), 'Nice run!');
    await userEvent.click(canvas.getByRole('button', { name: 'Send' }));
    await canvas.findByText("It went to popcorn, if they're online.");
    await expect(canvas.getByLabelText('Title')).toHaveValue('');
    await expect(canvas.getByLabelText('Message')).toHaveValue('');
  },
};
export const ToEveryone: Story = {
  decorators: answering({}),
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'Everyone' }));
    await userEvent.click(canvas.getByRole('button', { name: 'High' }));
    await userEvent.type(canvas.getByLabelText('Title'), 'Server update');
    await userEvent.type(canvas.getByLabelText('Message'), 'Restart in 5 minutes.');
    await userEvent.click(canvas.getByRole('button', { name: 'Send to everyone' }));
    await canvas.findByText('It went to everyone online.');
  },
};
export const FromTheUsersPage: Story = { args: { to: 'popcorn' }, decorators: answering({}) };
export const Sending: Story = {
  args: { to: 'popcorn' },
  decorators: answering(PENDING),
  play: async ({ canvas }) => {
    await userEvent.type(await canvas.findByLabelText('Title'), 'Hello');
    await userEvent.type(canvas.getByLabelText('Message'), 'Hi');
    await userEvent.click(canvas.getByRole('button', { name: 'Send' }));
  },
};
export const NoSuchPlayer: Story = {
  args: { to: 'nobody' },
  decorators: answering(new ApiError(404, "There's no player called nobody.")),
  play: async ({ canvas }) => {
    await userEvent.type(await canvas.findByLabelText('Title'), 'Hello');
    await userEvent.type(canvas.getByLabelText('Message'), 'Hi');
    await userEvent.click(canvas.getByRole('button', { name: 'Send' }));
    await canvas.findByText("Your message wasn't sent");
    await canvas.findByText("There's no player called nobody.");
    await expect(canvas.getByLabelText('Message')).toHaveValue('Hi');
  },
};
