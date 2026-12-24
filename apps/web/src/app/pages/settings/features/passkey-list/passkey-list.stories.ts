import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, userEvent, within } from 'storybook/test';
import { LINUX_APP, visitWith } from '../../../../../stories/desktop-app';
import { PASSKEYS } from '../../../../../stories/sample-data';
import { PENDING, storyApp } from '../../../../../stories/story-app';
import { PasskeyList } from './passkey-list';

const [macBook] = PASSKEYS;

const meta: Meta<PasskeyList> = {
  title: 'Pages/Settings/Features/Passkey list',
  component: PasskeyList,
};
export default meta;

type Story = StoryObj<PasskeyList>;

export const WithPasskeys: Story = {
  decorators: [storyApp({ api: { 'GET users/me/passkeys': PASSKEYS } })],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByText('MacBook')).toBeInTheDocument();
    await expect(canvas.getByText(/never used/)).toBeInTheDocument();
  },
};
export const NoPasskeys: Story = {
  decorators: [storyApp({ api: { 'GET users/me/passkeys': [] } })],
  play: async ({ canvasElement }) => {
    await expect(
      await within(canvasElement).findByText('You have no passkeys yet.'),
    ).toBeInTheDocument();
  },
};
export const Loading: Story = {
  decorators: [storyApp({ api: { 'GET users/me/passkeys': PENDING } })],
};
export const LinuxDesktopApp: Story = {
  tags: ['!autodocs'],
  decorators: [storyApp({ api: { 'GET users/me/passkeys': PASSKEYS } })],
  beforeEach: () => visitWith(LINUX_APP),
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('MacBook')).toBeInTheDocument();
    await expect(canvas.getByText(/You can't add a passkey here/)).toBeInTheDocument();
    await expect(canvas.queryByRole('button', { name: 'Add a passkey' })).toBeNull();
  },
};
export const Renaming: Story = {
  decorators: [storyApp({ api: { 'GET users/me/passkeys': PASSKEYS } })],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const [rename] = await canvas.findAllByRole('button', { name: 'Rename' });
    if (!rename) throw new Error('A passkey has a Rename button');
    await userEvent.click(rename);
    await expect(canvas.getByLabelText('Name')).toHaveValue(macBook?.name);
  },
};
export const Removing: Story = {
  decorators: [
    storyApp({
      api: {
        'GET users/me/passkeys': PASSKEYS,
        [`DELETE users/me/passkeys/${macBook?.id ?? ''}`]: PENDING,
      },
    }),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const [remove] = await canvas.findAllByRole('button', { name: 'Remove' });
    if (!remove) throw new Error('A passkey has a Remove button');
    await userEvent.click(remove);
    await expect(remove).toHaveAttribute('aria-busy', 'true');
  },
};
export const Adding: Story = {
  decorators: [
    storyApp({
      api: { 'GET users/me/passkeys': PASSKEYS, 'POST users/me/passkeys/options': PENDING },
    }),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const add = await canvas.findByRole('button', { name: 'Add a passkey' });
    await userEvent.click(add);
    await expect(add).toHaveAttribute('aria-busy', 'true');
  },
};
export const BlankName: Story = {
  decorators: [storyApp({ api: { 'GET users/me/passkeys': PASSKEYS } })],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const name = await canvas.findByLabelText('Name for a new passkey');
    await userEvent.clear(name);
    await userEvent.type(name, '   ');
    await userEvent.click(canvas.getByRole('button', { name: 'Add a passkey' }));
    await expect(name).toHaveAccessibleDescription(/has 1 to 40 characters/);
  },
};
