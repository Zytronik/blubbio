import type { RoomSummary } from '@blubbio/shared';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect } from 'storybook/test';
import { css } from 'styled-system/css';
import { ON_A_PHONE } from '../../../../../stories/galaxy';
import { ROOMS } from '../../../../../stories/sample-rooms';
import { RoomPlanet } from './room-planet';

const [VERSUS, FULL, PLAYING, HIGHSCORE] = ROOMS as [
  RoomSummary,
  RoomSummary,
  RoomSummary,
  RoomSummary,
];

const meta: Meta<RoomPlanet> = {
  title: 'Pages/Room listing/Features/Room planet',
  component: RoomPlanet,
  render: (args) => ({
    props: { ...args, space: css({ w: 'sidebar', p: 'section' }) },
    template: `<div data-galaxy [class]="space"><app-room-planet [room]="room" /></div>`,
  }),
};
export default meta;

type Story = StoryObj<RoomPlanet>;

export const Versus: Story = { args: { room: VERSUS } };
export const Sprint: Story = { args: { room: { ...FULL, maxPlayers: 8 } } };
export const Survival: Story = { args: { room: { ...PLAYING, status: 'waiting' } } };
export const Highscore: Story = { args: { room: HIGHSCORE } };
export const Full: Story = { args: { room: FULL } };
export const PlayingNow: Story = { args: { room: PLAYING } };
export const PlayersAreBiggerThanWatchers: Story = {
  args: { room: PLAYING },
  play: async ({ canvasElement }) => {
    const widths = [...canvasElement.querySelectorAll<HTMLElement>('app-player-moon')].map(
      (moon) => moon.offsetWidth,
    );
    const [plays, alsoPlays, watches, alsoWatches] = widths;
    await expect(plays).toBe(alsoPlays);
    await expect(watches).toBe(alsoWatches);
    await expect(plays).toBeGreaterThan(watches! * 1.5);
  },
};
export const EightPlayers: Story = {
  args: {
    room: {
      ...VERSUS,
      players: Array.from({ length: 8 }, (_, index) => ({
        username: `Player ${index}`,
        rank: 'b_plus' as const,
        playing: index < 2,
        host: index === 0,
      })),
    },
  },
};
export const LongName: Story = {
  args: { room: { ...FULL, maxPlayers: 8, name: 'WWWWWWWWWWWWWWWWWWWWWWWWWWWWWW' } },
};
export const NameSizedToItsPlanet: Story = {
  args: { room: VERSUS },
  play: async ({ canvas }) => {
    const name = canvas.getByText("simitomorrow's room");
    const word = document.createRange();
    word.setStart(name.firstChild!, 0);
    word.setEnd(name.firstChild!, "simitomorrow's".length);
    await expect(word.getClientRects()).toHaveLength(1);
    await expect(parseFloat(getComputedStyle(name).fontSize)).not.toBe(16);
  },
};
export const OnAPhone: Story = { globals: ON_A_PHONE, args: { room: PLAYING } };
