import type { Meta, StoryObj } from '@storybook/angular-vite';
import { storyApp } from '../../../stories/story-app';
import { Screen } from './screen';

const meta: Meta<Screen> = {
  title: 'UI/Screen',
  component: Screen,
  decorators: [storyApp({ session: null })],
  parameters: { layout: 'fullscreen' },
  args: { title: 'blubb.io', mode: 'menu', back: null },
  render: (args) => ({
    props: args,
    template: `
      <app-screen [title]="title" [mode]="mode" [back]="back">
        <p>The screen's content.</p>
      </app-screen>
    `,
  }),
};
export default meta;

type Story = StoryObj<Screen>;

export const Menu: Story = {};
export const Reading: Story = { args: { title: 'Patch notes', mode: 'reading', back: '/' } };
export const ModeWithBack: Story = { args: { title: 'Sprint', mode: 'sprint', back: '/solo' } };
