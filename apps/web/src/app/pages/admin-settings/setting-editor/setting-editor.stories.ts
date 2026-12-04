import type { Meta, StoryObj } from '@storybook/angular-vite';
import { SPRINT_SETTINGS } from '@blubbio/game';
import { SETTING_FIELDS, type SettingKey, type SettingField } from '@blubbio/shared';
import { SettingEditor } from './setting-editor';

function field(key: SettingKey): SettingField {
  const found = SETTING_FIELDS.find((candidate) => candidate.key === key);
  if (!found) throw new Error(`No setting ${key}`);
  return found;
}

const meta: Meta<SettingEditor> = {
  title: 'Pages/Admin settings/Setting editor',
  component: SettingEditor,
  render: (args) => ({
    props: args,
    template: `<app-setting-editor
      [field]="field"
      [value]="value"
      [general]="general"
      [overridable]="overridable"
      [overridden]="overridden"
    />`,
  }),
  args: { general: null, overridable: false, overridden: false },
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
// On a mode's tab, following the general value
export const SameAsGeneral: Story = {
  args: { field: field('refillRows'), value: 2, general: 2, overridable: true },
};
export const OwnValue: Story = {
  args: { field: field('refillRows'), value: 0, general: 2, overridable: true, overridden: true },
};
