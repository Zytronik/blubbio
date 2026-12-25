import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, userEvent, within } from 'storybook/test';
import { smallestGap } from '../../../stories/galaxy';
import { PROFILE } from '../../../stories/sample-data';
import { storyApp } from '../../../stories/story-app';
import { PlayerName } from './player-name';

const meta: Meta<PlayerName> = {
  title: 'Features/Player name',
  component: PlayerName,
  decorators: [storyApp({ session: null, api: { 'GET profiles/Zytronik': PROFILE } })],
  args: {
    username: 'Zytronik',
    align: 'start',
    cardAbove: false,
    picture: 'none',
    pictureSize: 'sm',
    avatarUrl: null,
    plain: false,
  },
  render: (args) => ({
    props: args,
    template: `<app-player-name [username]="username" [align]="align" [cardAbove]="cardAbove" [picture]="picture" [pictureSize]="pictureSize" [avatarUrl]="avatarUrl" [plain]="plain" />`,
  }),
};
export default meta;

type Story = StoryObj<PlayerName>;

export const Registered: Story = {};
export const CardAbove: Story = {
  args: { cardAbove: true, picture: 'start', avatarUrl: PROFILE.avatarUrl },
  render: (args) => ({
    props: args,
    template: `<div style="height: 100vh; display: flex; align-items: flex-end">
      <app-player-name [username]="username" [cardAbove]="cardAbove" [picture]="picture" [avatarUrl]="avatarUrl" />
    </div>`,
  }),
  play: async ({ canvasElement }) => {
    const name = await within(canvasElement).findByRole('link', { name: 'Zytronik' });
    await userEvent.hover(name);
    await expect(await within(canvasElement).findByText(/Joined/)).toBeInTheDocument();
    const card = canvasElement.querySelector('app-profile-card')?.getBoundingClientRect();
    const host = canvasElement.querySelector('app-player-name')?.getBoundingClientRect();
    await expect(card?.bottom).toBeCloseTo(host?.top ?? Infinity, 0);
  },
};
export const NotALink: Story = {
  args: { plain: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Zytronik')).toBeVisible();
    await expect(canvas.queryByRole('link')).toBeNull();
  },
};
export const Guest: Story = { args: { username: 'Guest-x7k2pq' } };
export const WithPicture: Story = {
  args: { picture: 'start', avatarUrl: PROFILE.avatarUrl },
  play: async ({ canvasElement }) => {
    const name = await within(canvasElement).findByRole('link', { name: 'Zytronik' });
    const picture = canvasElement.querySelector('a[aria-hidden="true"]');
    await expect(picture?.getAttribute('href')).toBe(name.getAttribute('href'));
    await expect(picture?.querySelector('img')).not.toBeNull();
  },
};
export const WithLineBelow: Story = {
  args: { picture: 'start', avatarUrl: PROFILE.avatarUrl },
  render: (args) => ({
    props: args,
    template: `<app-player-name [username]="username" [picture]="picture" [avatarUrl]="avatarUrl">
      <span>Last online 2 hours ago</span>
    </app-player-name>`,
  }),
};
export const PictureAtTheEnd: Story = {
  args: { picture: 'end', avatarUrl: PROFILE.avatarUrl, align: 'end' },
};
export const BadgePicture: Story = {
  args: { picture: 'end', pictureSize: 'badge', avatarUrl: PROFILE.avatarUrl, align: 'end' },
};
export const GuestWithPicture: Story = {
  args: { username: 'Guest-x7k2pq', picture: 'start' },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).queryByRole('link')).toBeNull();
  },
};
export const LongNameInANarrowList: Story = {
  args: { username: 'WWWWWWWWWWWWWWW', picture: 'start', avatarUrl: PROFILE.avatarUrl },
  render: (args) => ({
    props: args,
    template: `<div style="width: 96px">
      <app-player-name [username]="username" [picture]="picture" [avatarUrl]="avatarUrl" />
    </div>`,
  }),
  play: async ({ canvas, canvasElement }) => {
    const name = await canvas.findByRole('link', { name: 'WWWWWWWWWWWWWWW' });
    const picture = canvasElement.querySelector('app-avatar')!;
    await expect(smallestGap([picture, name])).toBeCloseTo(8, 0);
  },
};
