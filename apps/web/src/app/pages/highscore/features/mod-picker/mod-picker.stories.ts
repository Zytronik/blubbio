import type { Meta, StoryObj } from '@storybook/angular-vite';
import { HIGHSCORE_MODE_SETTINGS } from '../../../../../stories/sample-data';
import { storyApp } from '../../../../../stories/story-app';
import { ModPicker } from './mod-picker';

const meta: Meta<ModPicker> = {
  title: 'Pages/Highscore/Features/Mod picker',
  component: ModPicker,
  decorators: [storyApp({ session: null })],
  args: { settings: HIGHSCORE_MODE_SETTINGS.settings, selected: [] },
  render: (args) => ({
    props: args,
    template: `<app-mod-picker [settings]="settings" [(selected)]="selected" />`,
  }),
};
export default meta;

type Story = StoryObj<ModPicker>;

export const NoneOn: Story = {};
// Messy is on, so Easy can't be.
export const SomeOn: Story = { args: { selected: ['noAimLine', 'messy', 'noHold'] } };
// Only the mods a variant offers show.
export const FewOffered: Story = {
  args: {
    settings: {
      ...HIGHSCORE_MODE_SETTINGS.settings,
      mods: { ...HIGHSCORE_MODE_SETTINGS.settings.mods, messy: null, easy: null, rush: null },
    },
  },
};
