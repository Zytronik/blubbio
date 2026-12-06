import type { Meta, StoryObj } from '@storybook/angular-vite';
import { SURVIVAL_HEAD_START_SETTINGS } from '../../../../../stories/sample-data';
import { storyApp } from '../../../../../stories/story-app';
import { StartPicker } from './start-picker';

const meta: Meta<StartPicker> = {
  title: 'Pages/Survival/Features/Start picker',
  component: StartPicker,
  decorators: [storyApp({ session: null })],
  args: { settings: SURVIVAL_HEAD_START_SETTINGS.settings, selected: 0 },
  render: (args) => ({
    props: args,
    template: `<app-start-picker [settings]="settings" [(selected)]="selected" />`,
  }),
};
export default meta;

type Story = StoryObj<StartPicker>;

export const FromTheStart: Story = {};
// Two rows at a time, the worst rows
export const AtThreeMinutes: Story = { args: { selected: 180_000 } };
