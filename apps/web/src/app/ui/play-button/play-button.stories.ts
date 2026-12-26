import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { expect, userEvent, waitFor } from 'storybook/test';
import { css, cx } from 'styled-system/css';
import { PENDING, storyApp } from '../../../stories/story-app';
import { PLANET_COLORS } from '../../core/galaxy/galaxy-page';
import { SoloRun } from '../../core/game/solo-run';
import { PlayButton } from './play-button';

const meta: Meta<PlayButton> = {
  title: 'UI/Play button',
  component: PlayButton,
  args: { mode: 'sprint', look: 'card' },
  decorators: [
    moduleMetadata({ providers: [SoloRun] }),
    storyApp({ api: { 'GET game-settings/sprint': PENDING } }),
  ],
  render: (args) => ({
    props: {
      ...args,
      space: cx(PLANET_COLORS.sprint, css({ bg: 'bg.canvas', p: 'section' })),
      size: css({ stageW: 170, stageH: 170 }),
    },
    template: `
      <div data-galaxy [class]="space">
        <app-play-button [mode]="mode" [look]="look" [class]="size" />
      </div>
    `,
  }),
};
export default meta;

type Story = StoryObj<PlayButton>;

const starts: NonNullable<Story['play']> = async ({ canvas }) => {
  const play = canvas.getByRole('button', { name: 'play' });
  await waitFor(() => userEvent.click(play));
  await expect(play).toBeDisabled();
  await expect(play).toHaveAttribute('aria-busy', 'true');
};

export const Card: Story = {};
export const CardStarting: Story = { play: starts };
export const Round: Story = { args: { look: 'round' } };
export const RoundStarting: Story = { args: { look: 'round' }, play: starts };
