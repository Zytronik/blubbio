import { NO_PLACES } from '@blubbio/shared';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import { css } from 'styled-system/css';
import { ON_A_PHONE } from '../../../../../stories/galaxy';
import { ROOM } from '../../../../../stories/sample-rooms';
import { storyApp } from '../../../../../stories/story-app';
import { onScreen } from '../../../../core/galaxy/galaxy';
import { RoomSeat } from './room-seat';

const ranked = ROOM.players[0]!;
const guest = { ...ROOM.players[1]!, connected: true };
const watching = ROOM.players[2]!;

const meta: Meta<RoomSeat> = {
  title: 'Pages/Room/Features/Room seat',
  component: RoomSeat,
  decorators: [storyApp()],
  args: { player: ranked, mode: 'standard', managed: fn() },
  render: (args) => ({
    props: { ...args, space: css({ stageW: 360, p: '32', bg: 'bg.canvas', color: 'fg.default' }) },
    template: `
      <div data-galaxy [class]="space">
        <app-room-seat
          [player]="player"
          [mode]="mode"
          [manageable]="manageable"
          (managed)="managed()"
        />
      </div>
    `,
  }),
};
export default meta;

async function staysOnThePlanet(canvasElement: HTMLElement): Promise<void> {
  const planet = canvasElement.querySelector('app-player-moon')!;
  const words = [...canvasElement.querySelectorAll('app-player-name, [role="status"]')];
  await expect(words).toHaveLength(2);
  await waitFor(async () => {
    const { left, top, width } = planet.getBoundingClientRect();
    const middle = { x: left + width / 2, y: top + width / 2 };
    for (const word of words) {
      const box = word.getBoundingClientRect();
      for (const x of [box.left, box.right])
        for (const y of [box.top, box.bottom])
          await expect(Math.hypot(x - middle.x, y - middle.y)).toBeLessThanOrEqual(width / 2 + 2);
    }
  });
}

async function sitsOnTheRim(canvasElement: HTMLElement, part: HTMLElement): Promise<void> {
  const planet = onScreen(canvasElement.querySelector('app-player-moon')!);
  const moon = onScreen(part);
  const away = Math.hypot(moon.x - planet.x, moon.y - planet.y);
  await expect(away).toBeGreaterThan(planet.size / 2);
  await expect(away).toBeLessThan(planet.size / 2 + moon.size);
}

type Story = StoryObj<RoomSeat>;

export const Ready: Story = {
  play: async ({ canvas, canvasElement }) => {
    await waitFor(() => expect(canvas.getByText('#9 global')).toBeVisible());
    await expect(canvas.getByRole('img', { name: 'Switzerland' })).toBeVisible();
    const flag = canvas.getByRole('img', { name: 'Switzerland' });
    const planet = canvasElement.querySelector('app-player-moon')!;
    const places = [];
    for (const time of [8500, 12_250]) {
      for (const animation of canvasElement.getAnimations({ subtree: true })) {
        animation.pause();
        animation.currentTime = time;
      }
      places.push({ flag: onScreen(flag).y, planet: onScreen(planet).y });
    }
    const [before, after] = places as [(typeof places)[0], (typeof places)[0]];
    await expect(after.planet).toBeLessThan(before.planet);
    await expect(after.flag).toBe(before.flag);
  },
};
export const PlacedInSprint: Story = {
  args: { mode: 'sprint' },
  play: async ({ canvas }) => {
    await waitFor(() => expect(canvas.getByText('#3 global')).toBeVisible());
  },
};
export const NoPlaceInSurvival: Story = {
  args: { mode: 'survival' },
  play: async ({ canvas }) => {
    await waitFor(() => expect(canvas.getByText('unranked')).toBeVisible());
  },
};
export const NotReady: Story = {
  args: { player: { ...ranked, ready: false } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent('Not ready');
  },
};
export const Guest: Story = { args: { player: guest } };
export const Unranked: Story = { args: { player: { ...ranked, rank: null, places: NO_PLACES } } };
export const Reconnecting: Story = {
  args: { player: { ...ranked, connected: false } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent('Reconnecting');
  },
};
export const LongName: Story = {
  args: { player: { ...ranked, username: 'the_longest_name_there_is' }, manageable: true },
  play: ({ canvasElement }) => staysOnThePlanet(canvasElement),
};
export const OnAPhone: Story = {
  args: {
    player: { ...ranked, username: 'the_longest_name_there_is', connected: false },
    manageable: true,
  },
  globals: ON_A_PHONE,
  play: ({ canvasElement }) => staysOnThePlanet(canvasElement),
};
export const GuestOnAPhone: Story = {
  args: { player: guest },
  globals: ON_A_PHONE,
  play: async ({ canvas }) => {
    const name = canvas.getByText(guest.username);
    await expect(name.scrollWidth).toBeLessThanOrEqual(name.clientWidth);
  },
};
export const NoCountry: Story = {
  args: { player: { ...ranked, country: null } },
  play: async ({ canvas }) => {
    await waitFor(() => expect(canvas.getByText(/global/)).toBeVisible());
    await expect(canvas.queryByRole('img', { name: 'Switzerland' })).toBeNull();
  },
};
export const TopRank: Story = { args: { player: { ...ranked, rank: 'w_plus' } } };
export const OpenSeat: Story = { args: { player: null } };
export const WithOptions: Story = {
  args: { manageable: true },
  play: async ({ args, canvas, canvasElement }) => {
    const options = canvas.getByRole('button', { name: 'Options for Zytronik' });
    await waitFor(() => sitsOnTheRim(canvasElement, options));
    await waitFor(() => userEvent.click(options));
    await expect(args.managed).toHaveBeenCalledOnce();
  },
};
export const Watching: Story = { args: { player: watching } };
export const WatchingWithOptions: Story = { args: { player: watching, manageable: true } };
export const WatchingGuest: Story = {
  args: { player: { ...guest, playing: false, ready: false } },
};
export const WatchingAndReconnecting: Story = {
  args: { player: { ...watching, connected: false } },
  play: async ({ canvas }) => {
    await waitFor(() => expect(canvas.getByText(/reconnecting/)).toBeVisible());
  },
};
