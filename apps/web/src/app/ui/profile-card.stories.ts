import type { Meta, StoryObj } from '@storybook/angular-vite';
import { ProfileCard } from './profile-card';

/** Drawn inline: stories never load pictures from the network. */
function sample(width: number, height: number, from: string, to: string): string {
  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">`,
    `<linearGradient id="g"><stop offset="0" stop-color="${from}"/>`,
    `<stop offset="1" stop-color="${to}"/></linearGradient>`,
    '<rect width="100%" height="100%" fill="url(#g)"/></svg>',
  ].join('');
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

const meta: Meta<ProfileCard> = {
  title: 'UI/Profile card',
  component: ProfileCard,
  args: {
    size: 'preview',
    profile: {
      username: 'Zytronik',
      avatarUrl: sample(96, 96, '#0ca789', '#812151'),
      bannerUrl: sample(1920, 170, '#812151', '#0ca789'),
      joinedAt: '2026-12-01T10:00:00Z',
    },
  },
  render: (args) => ({
    props: args,
    template: `<app-profile-card [profile]="profile" [size]="size" style="max-width: 320px" />`,
  }),
};
export default meta;

type Story = StoryObj<ProfileCard>;

export const Preview: Story = {};
/** No picture or banner yet: the initial and an empty band */
export const WithoutImages: Story = {
  args: {
    profile: {
      username: 'simitomorrow',
      avatarUrl: null,
      bannerUrl: null,
      joinedAt: '2026-12-02T10:00:00Z',
    },
  },
};
export const Page: Story = {
  args: { size: 'page' },
  render: (args) => ({
    props: args,
    template: `<app-profile-card [profile]="profile" [size]="size" />`,
  }),
};
