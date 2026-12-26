import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { css } from 'styled-system/css';
import { ON_A_PHONE } from '../../../stories/galaxy';
import { storyApp } from '../../../stories/story-app';
import { FormButton } from '../form-button/form-button';
import { KeyHints } from './key-hints';

const space = css({ pos: 'relative', minH: 'practiceBoard', bg: 'bg.canvas' });

const meta: Meta<KeyHints> = {
  title: 'UI/Key hints',
  component: KeyHints,
  decorators: [storyApp(), moduleMetadata({ imports: [FormButton] })],
  args: { picks: 'planet', arrows: 'sideways', enter: 'launch' },
  parameters: { layout: 'fullscreen' },
  render: (args) => ({
    props: { ...args, space },
    template: `
      <div data-galaxy [class]="space">
        <app-key-hints [picks]="picks" [arrows]="arrows" [enter]="enter" />
      </div>
    `,
  }),
};
export default meta;

type Story = StoryObj<KeyHints>;

const withBack: Story['render'] = (args) => ({
  props: { ...args, space },
  template: `
    <div data-galaxy [class]="space">
      <app-key-hints [picks]="picks" [arrows]="arrows" [enter]="enter">
        <button type="button" appButton tone="secondary" size="sm">esc back</button>
      </app-key-hints>
    </div>
  `,
});

export const Hints: Story = {};
export const WithABackButton: Story = { args: { picks: 'mode', enter: 'go' }, render: withBack };
export const EveryArrow: Story = {
  args: { picks: 'room', arrows: 'all', enter: 'join' },
  render: withBack,
};
export const NothingToPick: Story = {
  args: { picks: undefined, enter: 'play' },
};
export const NothingToEnter: Story = {
  args: { picks: undefined, enter: null },
  render: withBack,
};
export const OnAPhone: Story = { globals: ON_A_PHONE, render: withBack };
