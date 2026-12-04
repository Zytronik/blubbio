import type { Meta, StoryObj } from '@storybook/angular-vite';
import { SPRINT_SEASONS } from '../../../stories/sample-data';
import { SeasonPicker } from './season-picker';

const meta: Meta<SeasonPicker> = {
  title: 'Components/Season picker',
  component: SeasonPicker,
  render: (args) => ({
    props: args,
    template: `<app-season-picker [seasons]="seasons" [selected]="selected" />`,
  }),
};
export default meta;

type Story = StoryObj<SeasonPicker>;

export const Current: Story = {
  args: { seasons: SPRINT_SEASONS, selected: SPRINT_SEASONS[0]?.id },
};
export const Past: Story = { args: { seasons: SPRINT_SEASONS, selected: SPRINT_SEASONS[1]?.id } };
// One season: nothing to pick
export const OnlyOne: Story = { args: { seasons: SPRINT_SEASONS.slice(0, 1), selected: null } };
