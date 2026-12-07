import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, within } from 'storybook/test';
import { PROFILE } from '../../../stories/sample-data';
import { storyApp } from '../../../stories/story-app';
import { PlayerName } from './player-name';

const meta: Meta<PlayerName> = {
  title: 'Features/Player name',
  component: PlayerName,
  decorators: [storyApp({ session: null, api: { 'GET profiles/Zytronik': PROFILE } })],
  args: { username: 'Zytronik', align: 'start', picture: 'none', avatarUrl: null },
  render: (args) => ({
    props: args,
    template: `<app-player-name [username]="username" [align]="align" [picture]="picture" [avatarUrl]="avatarUrl" />`,
  }),
};
export default meta;

type Story = StoryObj<PlayerName>;

export const Registered: Story = {};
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
export const GuestWithPicture: Story = {
  args: { username: 'Guest-x7k2pq', picture: 'start' },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).queryByRole('link')).toBeNull();
  },
};
