import type { Meta, StoryObj } from '@storybook/angular-vite';
import { sampleImage } from '../../../../../stories/sample-image';
import { STANDING } from '../../../../../stories/sample-data';
import { ProfileCard } from './profile-card';

const meta: Meta<ProfileCard> = {
  title: 'Pages/Profile/Features/Profile card',
  component: ProfileCard,
  args: {
    profile: {
      username: 'Zytronik',
      avatarUrl: sampleImage(96, 96, '#0ca789', '#812151'),
      bannerUrl: sampleImage(1920, 170, '#812151', '#0ca789'),
      joinedAt: '2026-12-01T10:00:00Z',
      ranked: null,
    },
  },
  render: (args) => ({
    props: args,
    template: `<app-profile-card [profile]="profile" style="max-width: 420px" />`,
  }),
};
export default meta;

type Story = StoryObj<ProfileCard>;

export const WithImages: Story = {};
export const WithoutImages: Story = {
  args: {
    profile: {
      username: 'simitomorrow',
      avatarUrl: null,
      bannerUrl: null,
      joinedAt: '2026-12-02T10:00:00Z',
      ranked: null,
    },
  },
};
export const Ranked: Story = {
  args: {
    profile: {
      username: 'Zytronik',
      avatarUrl: null,
      bannerUrl: null,
      joinedAt: '2026-12-01T10:00:00Z',
      ranked: STANDING,
    },
  },
};
