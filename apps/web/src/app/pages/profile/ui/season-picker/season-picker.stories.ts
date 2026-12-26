import type { Meta, StoryObj } from '@storybook/angular-vite';
import { SPRINT_SEASONS } from '../../../../../stories/sample-data';
import { SeasonPicker } from './season-picker';

const meta: Meta<SeasonPicker> = {
  title: 'Pages/Profile/UI/Season picker',
  component: SeasonPicker,
  args: { disabled: false, pending: false },
  render: (args) => ({
    props: args,
    template: `<app-season-picker
      [seasons]="seasons"
      [selected]="selected"
      [disabled]="disabled"
      [pending]="pending"
    />`,
  }),
};
export default meta;

type Story = StoryObj<SeasonPicker>;

export const Current: Story = {
  args: { seasons: SPRINT_SEASONS, selected: SPRINT_SEASONS[0]?.id },
};
export const Past: Story = { args: { seasons: SPRINT_SEASONS, selected: SPRINT_SEASONS[1]?.id } };
export const OnlyOne: Story = { args: { seasons: SPRINT_SEASONS.slice(0, 1), selected: null } };
export const Disabled: Story = {
  args: { seasons: SPRINT_SEASONS, selected: SPRINT_SEASONS[0]?.id, disabled: true },
};
export const Pending: Story = {
  args: { seasons: SPRINT_SEASONS, selected: SPRINT_SEASONS[1]?.id, pending: true },
};
