import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import { ROOM } from '../../../../../stories/sample-rooms';
import { PENDING, storyApp } from '../../../../../stories/story-app';
import { Dialog } from '../../../../features/dialog/dialog';
import { PlayerOptions } from './player-options';

let answer: unknown = PENDING;

const meta: Meta<PlayerOptions> = {
  title: 'Pages/Room/Features/Player options',
  component: PlayerOptions,
  decorators: [
    storyApp({
      socket: { 'room:host': (): unknown => answer, 'room:kick': (): unknown => answer },
    }),
  ],
  beforeEach: () => void (answer = PENDING),
  args: { player: ROOM.players[2]!, closed: fn() },
  render: (args) => ({
    props: args,
    moduleMetadata: { imports: [Dialog] },
    template: `
      <div data-galaxy>
        <app-dialog [title]="player.username" (closed)="closed()"><app-player-options [player]="player" [host]="host" (closed)="closed()" /></app-dialog>
      </div>
    `,
  }),
};
export default meta;

type Story = StoryObj<PlayerOptions>;

export const Player: Story = {};
export const TheHost: Story = {
  args: { host: true },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('button', { name: 'Make host' })).toBeNull();
  },
};
export const MakingHost: Story = {
  play: async ({ canvas }) => {
    const button = canvas.getByRole('button', { name: 'Make host' });
    await userEvent.click(button);
    await expect(button).toHaveAttribute('aria-busy', 'true');
    await expect(canvas.getByRole('button', { name: 'Kick' })).toBeDisabled();
  },
};
export const Kicking: Story = {
  play: async ({ canvas }) => {
    const button = canvas.getByRole('button', { name: 'Kick' });
    await userEvent.click(button);
    await expect(button).toHaveAttribute('aria-busy', 'true');
    await expect(canvas.getByRole('button', { name: 'Make host' })).toBeDisabled();
  },
};
export const Kicked: Story = {
  beforeEach: () => void (answer = { ok: true, room: ROOM }),
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Kick' }));
    await waitFor(() => expect(args.closed).toHaveBeenCalledOnce());
  },
};
export const Refused: Story = {
  beforeEach: () => void (answer = { ok: false, error: 'That player left.' }),
  play: async ({ args, canvas }) => {
    const button = canvas.getByRole('button', { name: 'Kick' });
    await userEvent.click(button);
    await waitFor(() => expect(button).toBeEnabled());
    await expect(args.closed).not.toHaveBeenCalled();
  },
};
