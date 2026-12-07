import type { Meta, StoryObj } from '@storybook/angular-vite';
import { DEFAULT_SCORE, SPRINT_SETTINGS, type AttackRow, type PointsRow } from '@blubbio/game';
import { ATTACK_LIMITS, SCORE_LIMITS } from '@blubbio/shared';
import { expect, within } from 'storybook/test';
import { ATTACK_COLUMNS, POINTS_COLUMNS, RulesEditor } from './rules-editor';

const meta: Meta<RulesEditor<AttackRow>> = {
  title: 'Features/Setting editor/UI/Rules editor',
  component: RulesEditor,
  args: {
    table: SPRINT_SETTINGS.attack,
    columns: ATTACK_COLUMNS,
    perfectClear: ATTACK_LIMITS.perfectClear,
    labelledBy: 'rules',
    clearSize: SPRINT_SETTINGS.rules.clearSize,
  },
  render: (args) => ({
    props: args,
    template: `<app-rules-editor
      [table]="table"
      [columns]="columns"
      [perfectClear]="perfectClear"
      [labelledBy]="labelledBy"
      [clearSize]="clearSize"
    />`,
  }),
};
export default meta;

type Story = StoryObj<RulesEditor<AttackRow>>;

export const Attack: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('rowheader', { name: '16+' })).toBeVisible();
    await expect(canvas.getByRole('rowheader', { name: 'Burning 3' })).toBeVisible();
    await expect(
      canvas.getByRole('combobox', { name: 'Burning 3 Messiness with a drop' }),
    ).toBeVisible();
  },
};

export const Points: StoryObj<RulesEditor<PointsRow>> = {
  args: {
    table: DEFAULT_SCORE,
    columns: POINTS_COLUMNS,
    perfectClear: SCORE_LIMITS.points,
  },
};
export const BiggerClearSize: Story = {
  args: { clearSize: 4 },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByRole('rowheader', { name: '4' })).toBeInTheDocument();
  },
};
