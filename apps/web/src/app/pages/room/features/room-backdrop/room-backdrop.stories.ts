import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, waitFor } from 'storybook/test';
import { css } from 'styled-system/css';
import { storyApp } from '../../../../../stories/story-app';
import { GALAXY_PAGE_STYLES } from '../../../../core/galaxy/galaxy-page';
import { RoomBackdrop } from './room-backdrop';
import { STAGE } from '../../../../../../theme/screens';

const meta: Meta<RoomBackdrop> = {
  title: 'Pages/Room/Features/Room backdrop',
  component: RoomBackdrop,
  decorators: [storyApp()],
  parameters: { layout: 'fullscreen' },
  render: (args) => ({
    props: { ...args, galaxyPage: GALAXY_PAGE_STYLES, sky: css({ bg: 'bg.canvas' }) },
    template: `
      <div data-galaxy [class]="sky">
        <div [class]="galaxyPage.page">
          <main [class]="galaxyPage.stage"><app-room-backdrop [planet]="planet" /></main>
        </div>
      </div>
    `,
  }),
};
export default meta;

type Story = StoryObj<RoomBackdrop>;

export const Versus: Story = {
  args: { planet: 'ranked' },
  play: async ({ canvasElement }) => {
    const planet = canvasElement.querySelector('app-planet')!;
    const stage = canvasElement.querySelector('main')!.getBoundingClientRect();
    await waitFor(() => {
      const { width } = planet.getBoundingClientRect();
      return expect(width / stage.width).toBeCloseTo(150 / STAGE.width, 1);
    });
    await expect(planet.getBoundingClientRect().top).toBeGreaterThan(stage.top + stage.height / 2);
  },
};
export const Sprint: Story = { args: { planet: 'sprint' } };
export const Highscore: Story = { args: { planet: 'highscore' } };
export const Survival: Story = { args: { planet: 'survival' } };
export const NoRoomYet: Story = { args: { planet: 'rooms' } };
