import type { Meta, StoryObj } from '@storybook/angular-vite';
import { DEFAULT_SCORE, SPRINT_SETTINGS } from '@blubbio/game';
import { ATTACK_LIMITS, SCORE_LIMITS } from '@blubbio/shared';
import { RulesEditor } from './rules-editor';

const meta: Meta<RulesEditor> = {
  title: 'Pages/Admin settings/Features/Rules editor',
  component: RulesEditor,
  args: {
    table: SPRINT_SETTINGS.attack,
    unit: 'Rows',
    values: ATTACK_LIMITS.rows,
    perfectClear: ATTACK_LIMITS.perfectClear,
    labelledBy: 'rules',
  },
  render: (args) => ({
    props: args,
    template: `<app-rules-editor
      [table]="table"
      [unit]="unit"
      [values]="values"
      [perfectClear]="perfectClear"
      [labelledBy]="labelledBy"
    />`,
  }),
};
export default meta;

type Story = StoryObj<RulesEditor>;

export const Attack: Story = {};
export const Points: Story = {
  args: {
    table: DEFAULT_SCORE,
    unit: 'Points',
    values: SCORE_LIMITS.points,
    perfectClear: SCORE_LIMITS.points,
  },
};
// The most rows a table may have: no Add a row
export const Full: Story = {
  args: {
    table: {
      ...SPRINT_SETTINGS.attack,
      byExtraBubbles: Array.from({ length: ATTACK_LIMITS.rules.max }, () => ({
        flat: 1,
        perCombo: 0,
        perHalfCombo: 0,
      })),
    },
  },
};
