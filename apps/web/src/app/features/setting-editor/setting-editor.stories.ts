import type { Meta, StoryObj } from '@storybook/angular-vite';
import { DEFAULT_MODS, DEFAULT_SCORE, SPRINT_SETTINGS, VERSUS_SETTINGS } from '@blubbio/game';
import {
  SETTING_FIELDS,
  type SettingEntry,
  type SettingField,
  type SettingKey,
  settingEntry,
  withSetting,
} from '@blubbio/shared';
import { SettingEditor } from './setting-editor';
import { storyApp } from '../../../stories/story-app';

function field(key: SettingKey): SettingField {
  const found = SETTING_FIELDS.find((candidate) => candidate.key === key);
  if (!found) throw new Error(`No setting ${key}`);
  return found;
}

// The field with a value set as the editor gets it from the page
function shown(key: SettingKey, value: unknown): { field: SettingField; entry: SettingEntry } {
  const edited = field(key);
  return { field: edited, entry: settingEntry(withSetting(VERSUS_SETTINGS, key, value), edited) };
}

const meta: Meta<SettingEditor> = {
  title: 'Features/Setting editor',
  component: SettingEditor,
  decorators: [storyApp()],
  render: (args) => ({
    props: args,
    template: `<app-setting-editor [field]="field" [entry]="entry" />`,
  }),
};
export default meta;

type Story = StoryObj<SettingEditor>;

export const WholeNumber: Story = { args: shown('columns', 8) };
export const Decimal: Story = { args: shown('flightHitbox', 0.35) };
export const Choice: Story = { args: shown('floating', 'count') };
export const Target: Story = { args: shown('clearTarget', 100) };
export const NoTarget: Story = { args: shown('clearTarget', null) };
export const OutOfRange: Story = { args: shown('columns', 40) };
export const AttackTable: Story = {
  args: shown('attack', SPRINT_SETTINGS.attack),
};
export const Rainbow: Story = {
  args: shown('rainbow', VERSUS_SETTINGS.rainbow),
};
export const RainbowOff: Story = { args: shown('rainbow', null) };
export const RainbowOutOfRange: Story = {
  args: shown('rainbow', { ...VERSUS_SETTINGS.rainbow, byCombo: [] }),
};
export const Burning: Story = {
  args: shown('burning', VERSUS_SETTINGS.burning),
};
export const BurningOff: Story = {
  args: shown('burning', { ...SPRINT_SETTINGS.burning, perBag: 0 }),
};
export const BurningOutOfRange: Story = {
  args: shown('burning', { ...VERSUS_SETTINGS.burning, everyBags: 0 }),
};
export const MessinessWeights: Story = {
  args: shown('prefillMessiness', SPRINT_SETTINGS.prefillMessiness),
};
export const MessinessWeightsNot100: Story = {
  args: shown('prefillMessiness', { ...SPRINT_SETTINGS.prefillMessiness, copyClean: 50 }),
};
export const Hold: Story = { args: shown('hold', 'once') };
export const Levels: Story = { args: shown('levels', SPRINT_SETTINGS.levels) };
export const LevelsOutOfOrder: Story = {
  args: shown('levels', [SPRINT_SETTINGS.levels[0], { ...SPRINT_SETTINGS.levels[0], from: 0 }]),
};
export const ScoreTable: Story = { args: shown('score', DEFAULT_SCORE) };
export const Mods: Story = { args: shown('mods', DEFAULT_MODS) };
export const HeadStarts: Story = {
  args: shown('headStarts', [60_000, 120_000, 180_000]),
};
export const NoHeadStarts: Story = { args: shown('headStarts', []) };
export const HeadStartsOutOfOrder: Story = {
  args: shown('headStarts', [120_000, 60_000]),
};
