import { inject } from '@angular/core';
import type { Role } from '@blubbio/shared';
import { applicationConfig, type Meta, type StoryObj } from '@storybook/angular-vite';
import { expect, userEvent } from 'storybook/test';
import { GALAXY_PAGE, inTheGalaxy } from '../../../stories/galaxy';
import { storyApp } from '../../../stories/story-app';
import { DESKTOP_SYSTEM, type DesktopSystem } from '../../core/desktop/desktop-app';
import { Galaxy, type GalaxyView } from '../../core/galaxy/galaxy';
import { GalaxyLinks } from './galaxy-links';

let galaxy: Galaxy | null = null;

function on(
  system: DesktopSystem | null,
  view: GalaxyView = 'welcome',
  session: Role = 'user',
): Story['decorators'] {
  return [
    applicationConfig({ providers: [{ provide: DESKTOP_SYSTEM, useValue: system }] }),
    storyApp({
      session,
      init: (): void => {
        galaxy = inject(Galaxy);
        galaxy.showWhileOpen(view);
      },
    }),
  ];
}

const meta: Meta<GalaxyLinks> = {
  title: 'Features/Galaxy links',
  component: GalaxyLinks,
  parameters: GALAXY_PAGE,
  decorators: inTheGalaxy,
  render: () => ({ template: '<ng-container />' }),
};
export default meta;

type Story = StoryObj<GalaxyLinks>;

export const OnWelcome: Story = {
  decorators: on('mac'),
  play: async ({ canvas }) => {
    await canvas.findByRole('link', { name: 'Desktop app' });
    await expect(canvas.queryByRole('link', { name: 'Channel' })).toBeNull();
  },
};
export const OnTheStartMenu: Story = {
  decorators: on('mac', 'start'),
  play: async ({ canvas }) => {
    await canvas.findByRole('link', { name: 'Channel' });
    await expect(canvas.queryByRole('link', { name: 'Admin' })).toBeNull();
  },
};
export const ForAnAdmin: Story = {
  decorators: on('mac', 'start', 'admin'),
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('link', { name: 'Admin' })).toBeInTheDocument();
  },
};
export const Focused: Story = {
  decorators: on('mac'),
  play: async ({ canvas }) => {
    const notes = await canvas.findByRole('link', { name: 'Patch notes' });
    await userEvent.tab();
    await userEvent.tab();
    await userEvent.tab();
    await expect(notes).toHaveFocus();
  },
};
export const NoDesktopApp: Story = {
  decorators: on(null),
  play: async ({ canvas }) => {
    await canvas.findByRole('link', { name: 'Wiki' });
    await expect(canvas.queryByRole('link', { name: 'Desktop app' })).toBeNull();
  },
};
export const StayWhileThePageChanges: Story = {
  decorators: on('mac'),
  play: async ({ canvas }) => {
    const wiki = await canvas.findByRole('link', { name: 'Wiki' });
    const before = wiki.offsetLeft;
    galaxy?.show('start');
    await canvas.findByRole('link', { name: 'Roadmap' });
    await expect(canvas.getByRole('link', { name: 'Wiki' })).toBe(wiki);
    await expect(wiki.offsetLeft).toBe(before);
  },
};
