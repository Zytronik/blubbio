import type { Meta, StoryObj } from '@storybook/angular-vite';
import { applicationConfig } from '@storybook/angular-vite';
import type { SharedGame } from '../../core/devtools/devtools-link';
import { DevtoolsLink } from '../../core/devtools/devtools-link';
import { DEVTOOLS_MATCH, DEVTOOLS_SOLO } from '../../../stories/sample-data';
import { storyApp } from '../../../stories/story-app';
import { DevtoolsPage } from './devtools-page';

function watching(games: SharedGame[]): ReturnType<typeof applicationConfig> {
  const link: Pick<DevtoolsLink, 'announce' | 'games' | 'edit'> = {
    announce: () => undefined,
    games: () => games,
    edit: () => Promise.resolve({ ok: true }),
  };
  return applicationConfig({ providers: [{ provide: DevtoolsLink, useValue: link }] });
}

const meta: Meta<DevtoolsPage> = {
  title: 'Pages/Devtools/Page',
  component: DevtoolsPage,
  parameters: { layout: 'fullscreen' },
};
export default meta;

type Story = StoryObj<DevtoolsPage>;

export const Match: Story = {
  decorators: [storyApp({ session: 'admin' }), watching([DEVTOOLS_MATCH])],
};
export const SeveralGames: Story = {
  decorators: [storyApp({ session: 'admin' }), watching([DEVTOOLS_SOLO, DEVTOOLS_MATCH])],
};
export const NothingWatched: Story = {
  decorators: [storyApp({ session: 'admin' }), watching([])],
};
