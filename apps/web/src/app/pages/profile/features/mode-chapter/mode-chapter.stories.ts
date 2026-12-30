import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular-vite';
import { expect } from 'storybook/test';
import { css } from 'styled-system/css';
import { ON_A_PHONE } from '../../../../../stories/galaxy';
import { ModeChapter } from './mode-chapter';

const space = css({
  p: { base: 'gutter', _wide: 'section' },
  bg: 'bg.canvas',
  color: 'fg.default',
  minH: 'screen',
});

const meta: Meta<ModeChapter> = {
  title: 'Pages/Profile/Features/Mode chapter',
  component: ModeChapter,
  decorators: [moduleMetadata({ imports: [ModeChapter] })],
  args: {
    mode: 'survival',
    caption: 'The last 9 runs',
    ranking: { globalPlace: 2, players: 948, nationalPlace: 1, nationalPlayers: 44, country: 'CH' },
    statsOf: 'All runs',
    stats: [
      { label: 'BPS', value: '1.21' },
      { label: 'Best combo', value: 9 },
      { label: 'Average', value: '6:31.000' },
      { label: 'Runs', value: 74 },
    ],
  },
  render: (args) => ({
    props: { ...args, space },
    template: `
      <div data-galaxy [class]="space">
        <app-mode-chapter [mode]="mode" [ranking]="ranking" [caption]="caption" [statsOf]="statsOf" [stats]="stats">
          <p slot="headline">The best result</p>
          <p slot="season">The season</p>
          <p slot="graph">The graph</p>
          <p>The games</p>
        </app-mode-chapter>
      </div>
    `,
  }),
};
export default meta;

type Story = StoryObj<ModeChapter>;

export const Played: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('tabpanel', { name: 'Survival' })).toBeInTheDocument();
  },
};
export const NotPlayed: Story = { args: { ranking: null, caption: '', stats: [] } };
export const OnAPhone: Story = { globals: ON_A_PHONE };
