import type { Meta, StoryObj } from '@storybook/angular-vite';
import { storyApp } from '../../../stories/story-app';
import { ScorePage } from './score-page';

const meta: Meta<ScorePage> = {
  title: 'Pages/Highscore',
  component: ScorePage,
  decorators: [storyApp()],
  parameters: { layout: 'fullscreen' },
};
export default meta;

type Story = StoryObj<ScorePage>;

export const NotBuiltYet: Story = {};
