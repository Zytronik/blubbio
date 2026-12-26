import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, fireEvent, userEvent, within } from 'storybook/test';
import { LEADERBOARD } from '../../../stories/sample-data';
import { visitWith } from '../../../stories/desktop-app';
import { PHONE, TABLET, deviceWith } from '../../../stories/play-device';
import { storyApp } from '../../../stories/story-app';
import { SoloScreen } from './solo-screen';

const meta: Meta<SoloScreen> = {
  title: 'Features/Solo screen',
  component: SoloScreen,
  parameters: { layout: 'fullscreen' },
  decorators: [storyApp({ api: { 'GET solo/sprint/leaderboard': LEADERBOARD } })],
  args: { mode: 'sprint' },
};
export default meta;
type Story = StoryObj<SoloScreen>;

export const Lobby: Story = {};

export const WithAbout: Story = {
  args: { about: 'Clear the bubbles to win as fast as you can.' },
};

export const PhoneWithAKeyboard: Story = {
  beforeEach: () => deviceWith(PHONE),
  play: async ({ canvas }) => {
    await canvas.findByText(/too small to play/);
    await userEvent.keyboard('a');
    await expect(canvas.getByText(/too small to play/)).toBeInTheDocument();
    await expect(canvas.queryByRole('button', { name: 'Play' })).toBeNull();
  },
};

export const PhoneWithAMouse: Story = {
  beforeEach: () => {
    const leave = visitWith('Mozilla/5.0 (Linux; Android 16; Pixel 10) Chrome/156.0.0.0 Mobile');
    const restore = deviceWith({ 'min-device': false, 'any-hover': true });
    return () => {
      leave();
      restore();
    };
  },
  play: async ({ canvas }) => {
    await canvas.findByText(/too small to play/);
    await expect(canvas.queryByRole('button', { name: 'Play' })).toBeNull();
  },
};

export const ComputerZoomedIn: Story = {
  beforeEach: () => deviceWith({ 'min-device': false, '(pointer: coarse)': false }),
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('button', { name: 'Play' })).toBeInTheDocument();
    await expect(canvas.queryByText(/too small to play/)).toBeNull();
  },
};

export const TabletWithAPen: Story = {
  beforeEach: () => deviceWith({ ...TABLET, 'any-pointer': true }),
  play: async ({ canvas }) => {
    await canvas.findByText(/need a keyboard/);
    await expect(canvas.queryByRole('button', { name: 'Play' })).toBeNull();
  },
};

export const TabletThatGetsAKeyboard: Story = {
  beforeEach: () => deviceWith(TABLET),
  play: async ({ canvas }) => {
    await canvas.findByText(/need a keyboard/);
    await expect(canvas.queryByRole('button', { name: 'Play' })).toBeNull();
    await fireEvent.keyDown(document.body, { key: 'Unidentified', code: '' });
    await expect(canvas.queryByRole('button', { name: 'Play' })).toBeNull();
    await userEvent.keyboard('a');
    await expect(await canvas.findByRole('button', { name: 'Play' })).toBeInTheDocument();
  },
};

export const Playing: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: 'Play' }));
    await expect(
      await canvas.findByRole('complementary', { name: 'Stats' }, { timeout: 5000 }),
    ).toBeInTheDocument();
  },
};
