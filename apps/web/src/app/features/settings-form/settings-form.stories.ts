import type { Meta, StoryObj } from '@storybook/angular-vite';
import { inBothGalaxyLooks } from '../../../stories/galaxy';
import { VERSUS_SETTINGS } from '@blubbio/game';
import { usesSetting } from '@blubbio/shared';
import { settingGroups } from '../../core/game/setting-groups';
import { storyApp } from '../../../stories/story-app';
import { SettingsForm } from './settings-form';

const meta: Meta<SettingsForm> = {
  title: 'Features/Settings form',
  component: SettingsForm,
  decorators: [storyApp()],
};
export default meta;
type Story = StoryObj<SettingsForm>;

export const ModeSettings: Story = {
  args: {
    groups: settingGroups((field) => field.scope === 'mode' && usesSetting(field, 'versus')),
    settings: VERSUS_SETTINGS,
  },
};

export const GlobalSettings: Story = {
  args: {
    groups: settingGroups((field) => field.scope === 'global'),
    settings: VERSUS_SETTINGS,
  },
};
export const InTheGalaxy: Story = {
  args: ModeSettings.args,
  render: (args) => ({
    props: args,
    template: inBothGalaxyLooks(`<app-settings-form [groups]="groups" [settings]="settings" />`),
  }),
};
