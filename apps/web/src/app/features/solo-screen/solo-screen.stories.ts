import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { expect, userEvent, waitFor } from 'storybook/test';
import { HIGHSCORE_MODE_SETTINGS } from '../../../stories/sample-data';
import { storyApp } from '../../../stories/story-app';
import { PlayButton } from '../../ui/play-button/play-button';
import { SoloScreen } from './solo-screen';

const ONE_SECOND_GAME = {
  ...HIGHSCORE_MODE_SETTINGS,
  settings: { ...HIGHSCORE_MODE_SETTINGS.settings, timeLimit: 1000 },
};

const meta: Meta<SoloScreen> = {
  title: 'Features/Solo screen',
  component: SoloScreen,
  parameters: { layout: 'fullscreen' },
  decorators: [
    moduleMetadata({ imports: [PlayButton] }),
    storyApp({ api: { 'GET game-settings/highscore': ONE_SECOND_GAME } }),
  ],
  render: () => ({
    template: `
      <app-solo-screen mode="sprint">
        <ng-template><app-play-button mode="sprint" /></ng-template>
      </app-solo-screen>
    `,
  }),
};
export default meta;

type Story = StoryObj<SoloScreen>;

export const Lobby: Story = {
  play: async ({ canvas }) => {
    await canvas.findByRole('button', { name: 'play' });
  },
};
export const Playing: Story = {
  play: async ({ canvas }) => {
    const play = await canvas.findByRole('button', { name: 'play' });
    await waitFor(() => userEvent.click(play));
    await canvas.findByRole('complementary', { name: 'Stats' }, { timeout: 5000 });
    await waitFor(() => expect(canvas.queryByRole('button', { name: 'play' })).toBeNull());
  },
};
export const Results: Story = {
  render: () => ({
    template: `
      <app-solo-screen mode="highscore">
        <ng-template><app-play-button mode="highscore" /></ng-template>
      </app-solo-screen>
    `,
  }),
  play: async ({ canvas, canvasElement }) => {
    const play = await canvas.findByRole('button', { name: 'play' });
    await waitFor(() => userEvent.click(play));
    await waitFor(() => expect(canvasElement.querySelector('app-solo-results')).not.toBeNull(), {
      timeout: 12_000,
    });
  },
};
