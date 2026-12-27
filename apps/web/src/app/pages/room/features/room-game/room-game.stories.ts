import { signal } from '@angular/core';
import { SPRINT_SETTINGS, VERSUS_SETTINGS } from '@blubbio/game';
import type { RoomGame as Game } from '@blubbio/shared';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, fn, userEvent, waitFor, type within } from 'storybook/test';
import { ROOM } from '../../../../../stories/sample-rooms';
import { PENDING, storyApp } from '../../../../../stories/story-app';
import { Dialog } from '../../../../features/dialog/dialog';
import { RoomGame } from './room-game';

const VERSUS: Game = { mode: 'standard', settings: VERSUS_SETTINGS };
const game = signal(VERSUS);
const players = signal(2);
let answer: unknown = PENDING;

const meta: Meta<RoomGame> = {
  title: 'Pages/Room/Features/Room game',
  component: RoomGame,
  decorators: [storyApp({ socket: { 'room:game': (): unknown => answer } })],
  beforeEach: () => void (answer = PENDING),
  args: { game: VERSUS, closed: fn() },
  render: (args) => ({
    props: args,
    moduleMetadata: { imports: [Dialog] },
    template: `<div data-galaxy><app-dialog [wide]="true" title="Game settings" (closed)="closed()"><app-room-game [game]="game" (closed)="closed()" /></app-dialog></div>`,
  }),
};
export default meta;

type Story = StoryObj<RoomGame>;

async function setColors(canvas: ReturnType<typeof within>, value: string): Promise<HTMLElement> {
  const colors = canvas.getByRole('spinbutton', { name: 'Colors' });
  await userEvent.clear(colors);
  await userEvent.type(colors, value);
  return canvas.getByRole('button', { name: 'Use these settings' });
}

export const Versus: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Use these settings' })).toBeDisabled();
    await expect(canvas.getByRole('button', { name: 'Undo changes' })).toBeDisabled();
  },
};
export const SprintRace: Story = {
  args: { game: { mode: 'sprint', settings: SPRINT_SETTINGS } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('spinbutton', { name: 'Bubbles to win' })).toBeInTheDocument();
    await expect(canvas.queryByText('Attack')).toBeNull();
  },
};
export const Changed: Story = {
  play: async ({ canvas }) => {
    await expect(await setColors(canvas, '5')).toBeEnabled();
  },
};
export const KeepsChangesWhenTheRoomUpdates: Story = {
  beforeEach: () => {
    game.set(VERSUS);
    players.set(2);
  },
  render: () => ({
    props: { game, players },
    template: `<div data-galaxy><p>{{ players() }} players</p><app-room-game [game]="game()" /></div>`,
  }),
  play: async ({ canvas }) => {
    await setColors(canvas, '5');
    game.set(structuredClone(VERSUS));
    players.set(3);
    await canvas.findByText('3 players');
    await expect(canvas.getByRole('spinbutton', { name: 'Colors' })).toHaveValue(5);
    game.set({ mode: 'sprint', settings: SPRINT_SETTINGS });
    await waitFor(() =>
      expect(canvas.getByRole('spinbutton', { name: 'Colors' })).toHaveValue(
        SPRINT_SETTINGS.rules.colors,
      ),
    );
  },
};
export const Saving: Story = {
  play: async ({ canvas }) => {
    const save = await setColors(canvas, '5');
    await userEvent.click(save);
    await expect(save).toHaveAttribute('aria-busy', 'true');
  },
};
export const Saved: Story = {
  beforeEach: () => void (answer = { ok: true, room: ROOM }),
  play: async ({ args, canvas }) => {
    await userEvent.click(await setColors(canvas, '5'));
    await waitFor(() => expect(args.closed).toHaveBeenCalledOnce());
  },
};
export const Refused: Story = {
  beforeEach: () => void (answer = { ok: false, error: 'Only between games.' }),
  play: async ({ args, canvas }) => {
    const save = await setColors(canvas, '5');
    await userEvent.click(save);
    await waitFor(() => expect(save).toBeEnabled());
    await expect(args.closed).not.toHaveBeenCalled();
  },
};
export const OutOfRange: Story = {
  play: async ({ canvas }) => {
    await expect(await setColors(canvas, '9')).toBeDisabled();
  },
};
