import type { Meta, StoryObj } from '@storybook/angular-vite';
import { DEFAULT_MODS, DEFAULT_SCORE, SPRINT_SETTINGS, VERSUS_SETTINGS } from '@blubbio/game';
import { SETTING_FIELDS, type SettingKey, type SettingField } from '@blubbio/shared';
import { SettingEditor } from './setting-editor';

function field(key: SettingKey): SettingField {
  const found = SETTING_FIELDS.find((candidate) => candidate.key === key);
  if (!found) throw new Error(`No setting ${key}`);
  return found;
}

const meta: Meta<SettingEditor> = {
  title: 'Pages/Admin settings/Features/Setting editor',
  component: SettingEditor,
  render: (args) => ({
    props: args,
    template: `<app-setting-editor [field]="field" [value]="value" />`,
  }),
};
export default meta;

type Story = StoryObj<SettingEditor>;

export const WholeNumber: Story = { args: { field: field('columns'), value: 8 } };
export const Decimal: Story = { args: { field: field('flightHitbox'), value: 0.35 } };
export const Choice: Story = { args: { field: field('floating'), value: 'count' } };
export const Target: Story = { args: { field: field('clearTarget'), value: 100 } };
export const NoTarget: Story = { args: { field: field('clearTarget'), value: null } };
export const OutOfRange: Story = { args: { field: field('columns'), value: 40 } };
export const MessinessTable: Story = {
  args: { field: field('messiness'), value: SPRINT_SETTINGS.messiness },
};
export const AttackTable: Story = {
  args: { field: field('attack'), value: SPRINT_SETTINGS.attack },
};
export const Rainbow: Story = {
  args: { field: field('rainbow'), value: VERSUS_SETTINGS.rainbow },
};
export const RainbowOff: Story = { args: { field: field('rainbow'), value: null } };
export const RainbowOutOfRange: Story = {
  args: { field: field('rainbow'), value: { ...VERSUS_SETTINGS.rainbow, byCombo: [] } },
};
export const Burning: Story = {
  args: { field: field('burning'), value: VERSUS_SETTINGS.burning },
};
export const BurningOff: Story = {
  args: { field: field('burning'), value: SPRINT_SETTINGS.burning },
};
export const BurningOutOfRange: Story = {
  args: { field: field('burning'), value: { ...VERSUS_SETTINGS.burning, everyBags: 0 } },
};
export const OnOff: Story = { args: { field: field('hold'), value: true } };
export const Levels: Story = { args: { field: field('levels'), value: SPRINT_SETTINGS.levels } };
export const LevelsOutOfOrder: Story = {
  args: {
    field: field('levels'),
    value: [SPRINT_SETTINGS.levels[0], { ...SPRINT_SETTINGS.levels[0], from: 0 }],
  },
};
export const ScoreTable: Story = { args: { field: field('score'), value: DEFAULT_SCORE } };
export const Mods: Story = { args: { field: field('mods'), value: DEFAULT_MODS } };
export const HeadStarts: Story = {
  args: { field: field('headStarts'), value: [60_000, 120_000, 180_000] },
};
export const NoHeadStarts: Story = { args: { field: field('headStarts'), value: [] } };
export const HeadStartsOutOfOrder: Story = {
  args: { field: field('headStarts'), value: [120_000, 60_000] },
};
