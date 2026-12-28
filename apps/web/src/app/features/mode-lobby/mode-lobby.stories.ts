import { inject, provideAppInitializer } from '@angular/core';
import type { SoloMode } from '@blubbio/shared';
import {
  applicationConfig,
  moduleMetadata,
  type Meta,
  type StoryObj,
} from '@storybook/angular-vite';
import { expect, fireEvent, userEvent, waitFor } from 'storybook/test';
import { css } from 'styled-system/css';
import { GALAXY_PAGE, ON_A_PHONE, inTheGalaxy } from '../../../stories/galaxy';
import { PENDING, storyApp } from '../../../stories/story-app';
import { Galaxy } from '../../core/galaxy/galaxy';
import { hasLanded } from '../../core/galaxy/has-landed';
import { SoloRun } from '../../core/game/solo-run';
import { PlayButton } from '../../ui/play-button/play-button';
import { ModeLobby } from './mode-lobby';

const openOnRanked = applicationConfig({
  providers: [provideAppInitializer(() => inject(Galaxy).showWhileOpen('ranked'))],
});

function openOn(mode: SoloMode): ReturnType<typeof applicationConfig> {
  return applicationConfig({
    providers: [provideAppInitializer(() => inject(Galaxy).showModeWhileOpen(mode))],
  });
}

const meta: Meta<ModeLobby> = {
  title: 'Features/Mode lobby',
  component: ModeLobby,
  parameters: GALAXY_PAGE,
  decorators: [
    openOn('sprint'),
    moduleMetadata({ imports: [PlayButton], providers: [SoloRun] }),
    storyApp({ api: { 'GET game-settings/sprint': PENDING } }),
    ...inTheGalaxy,
  ],
  args: { mode: 'sprint' },
  render: ({ mode }) => ({
    props: {
      mode,
      place: css({ pos: 'absolute', stageX: 100, stageY: 400, stageW: 170, stageH: 130 }),
    },
    template: `
      <app-mode-lobby [mode]="mode">
        <app-play-button [mode]="mode" [class]="place" />
        <button type="button">something else</button>
      </app-mode-lobby>
    `,
  }),
};
export default meta;

type Story = StoryObj<ModeLobby>;

export const WithAPlayButton: Story = {
  play: async ({ canvas }) => {
    await canvas.findByRole('heading', { name: 'sprint' });
    await expect(canvas.getByText('enter play')).toBeInTheDocument();
  },
};
export const Highscore: Story = {
  args: { mode: 'highscore' },
  decorators: [openOn('highscore')],
  play: async ({ canvas }) => {
    const title = await canvas.findByRole('heading', { name: 'highscore' });
    await expect(title.previousElementSibling).toHaveTextContent('Singleplayer');
  },
};
export const Survival: Story = {
  args: { mode: 'survival' },
  decorators: [openOn('survival')],
  play: async ({ canvas }) => {
    await canvas.findByRole('heading', { name: 'survival' });
  },
};
export const Ranked: Story = {
  decorators: [openOnRanked],
  render: () => ({ template: `<app-mode-lobby mode="ranked" />` }),
  play: async ({ canvas }) => {
    const title = await canvas.findByRole('heading', { name: 'ranked' });
    await expect(title.previousElementSibling).toHaveTextContent('Multiplayer');
    await expect(canvas.getByRole('link', { name: 'Back' })).toHaveAttribute(
      'href',
      expect.stringMatching(/\/multi$/),
    );
  },
};
export const WithoutAPlayButton: Story = {
  render: () => ({ template: `<app-mode-lobby mode="sprint" />` }),
  play: async ({ canvas }) => {
    await canvas.findByRole('link', { name: 'Back' });
    await expect(canvas.queryByText('enter play')).toBeNull();
  },
};
export const StartingWithEnter: Story = {
  play: async ({ canvas }) => {
    const play = canvas.getByRole('button', { name: 'play' });
    await waitFor(async () => {
      await fireEvent.keyDown(document.body, { key: 'Enter', code: 'Enter' });
      await expect(play).toBeDisabled();
    });
    await expect(play).toHaveAttribute('aria-busy', 'true');
  },
};
export const EnterOnAnotherButtonStartsNothing: Story = {
  play: async ({ canvas }) => {
    const other = canvas.getByRole('button', { name: 'something else' });
    const play = canvas.getByRole('button', { name: 'play' });
    await waitFor(() => expect(hasLanded(play)).toBe(true));
    other.focus();
    await userEvent.keyboard('{Enter}');
    await expect(play).toBeEnabled();
  },
};
export const RStartsNothing: Story = {
  play: async ({ canvas }) => {
    const play = canvas.getByRole('button', { name: 'play' });
    await waitFor(() => expect(hasLanded(play)).toBe(true));
    await fireEvent.keyDown(document.body, { key: 'r', code: 'KeyR' });
    await expect(play).toBeEnabled();
  },
};
export const OnAPhone: Story = { globals: ON_A_PHONE };
export const HighscoreOnAPhone: Story = {
  args: { mode: 'highscore' },
  globals: ON_A_PHONE,
  decorators: [openOn('highscore')],
};
