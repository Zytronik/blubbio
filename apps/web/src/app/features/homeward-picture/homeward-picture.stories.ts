import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, waitFor } from 'storybook/test';
import { css } from 'styled-system/css';
import { GALAXY_PAGE } from '../../../stories/galaxy';
import { PROFILE } from '../../../stories/sample-data';
import { storyApp } from '../../../stories/story-app';
import { onScreen } from '../../core/galaxy/galaxy';
import { HomewardPicture } from './homeward-picture';

const HOMECOMING = {
  page: '/multi/ranked',
  username: PROFILE.username,
  avatarUrl: PROFILE.avatarUrl,
  from: { x: 160, y: 140, size: 160, rotate: '0deg' },
  spot: { x: 600, y: 60, size: 40 },
  hasPicture: true,
  toTheBadge: true,
};

const meta: Meta<HomewardPicture> = {
  title: 'Features/Homeward picture',
  component: HomewardPicture,
  parameters: GALAXY_PAGE,
  decorators: [storyApp()],
  args: { homecoming: HOMECOMING },
  render: (args) => ({
    props: {
      ...args,
      target: css({
        pos: 'fixed',
        minW: '40',
        h: '40',
        ps: '48',
        display: 'flex',
        alignItems: 'center',
        borderWidth: 'thin',
        borderStyle: 'dashed',
        borderColor: 'border.subtle',
        rounded: 'full',
        pe: '16',
      }),
    },
    template: `
      <span [class]="target" style="left: 580px; top: 40px">Zytronik</span>
      <app-homeward-picture [homecoming]="homecoming" />
    `,
  }),
};
export default meta;

type Story = StoryObj<HomewardPicture>;

const landsOnItsSpot: Story['play'] = async ({ canvasElement }) => {
  const picture = canvasElement.querySelector('app-avatar')!;
  await waitFor(() => expect(onScreen(picture).x).toBeCloseTo(600, 0), { timeout: 5000 });
  await expect(onScreen(picture).size).toBeCloseTo(40, 0);
};

export const ToTheBadge: Story = { play: landsOnItsSpot };
export const ToANameWithoutAPicture: Story = {
  args: { homecoming: { ...HOMECOMING, hasPicture: false, toTheBadge: false } },
  play: landsOnItsSpot,
};
