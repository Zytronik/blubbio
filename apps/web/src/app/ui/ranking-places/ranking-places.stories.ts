import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect } from 'storybook/test';
import { css } from 'styled-system/css';
import { inBothGalaxyLooks, ON_A_PHONE } from '../../../stories/galaxy';
import { RankingPlaces } from './ranking-places';

const ranking = {
  globalPlace: 1_041,
  players: 12_840,
  nationalPlace: 3,
  nationalPlayers: 58,
  country: 'CH',
};

const meta: Meta<RankingPlaces> = {
  title: 'UI/Ranking places',
  component: RankingPlaces,
  args: { ranking },
  render: (args) => ({
    props: args,
    template: inBothGalaxyLooks(`<app-ranking-places style="flex: 1" [ranking]="ranking" />`),
  }),
};
export default meta;

type Story = StoryObj<RankingPlaces>;

export const GlobalAndNational: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getAllByText('of 12,840 players')).toHaveLength(2);
    await expect(canvas.getAllByText('Switzerland')).toHaveLength(2);
  },
};
const colorOf = (element: Element): string => getComputedStyle(element).color;

export const TopThree: Story = {
  render: () => ({
    props: {
      space: css({
        display: 'grid',
        gap: '16',
        p: 'section',
        bg: 'bg.canvas',
        color: 'fg.default',
      }),
      rankings: [1, 2, 3, 4].map((place) => ({
        ...ranking,
        globalPlace: place + 3,
        nationalPlace: place,
      })),
    },
    template: `
      <div data-galaxy [class]="space">
        @for (ranking of rankings; track $index) {
          <app-ranking-places [ranking]="ranking" />
          <app-ranking-places [ranking]="ranking" [compact]="true" />
        }
      </div>
    `,
  }),
  play: async ({ canvas }) => {
    const colors = ['#1', '#2', '#3', '#5'].map((place) => colorOf(canvas.getAllByText(place)[0]!));
    await expect(new Set(colors).size).toBe(4);
    await expect(colorOf(canvas.getAllByText('#6')[0]!)).toBe(colors[3]);
  },
};
export const OnlyPlayer: Story = {
  args: {
    ranking: { ...ranking, globalPlace: 1, players: 1, nationalPlace: 1, nationalPlayers: 1 },
  },
};
export const NoPlaceYet: Story = {
  args: { ranking: { ...ranking, globalPlace: null, nationalPlace: null } },
};
export const WithoutACountry: Story = {
  args: { ranking: { ...ranking, nationalPlace: null, nationalPlayers: null, country: null } },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByText('Global')).toHaveLength(2);
    await expect(canvas.queryByText('Switzerland')).toBeNull();
  },
};
export const LongCountryName: Story = {
  args: { ranking: { ...ranking, country: 'BA' } },
  globals: ON_A_PHONE,
};
export const Compact: Story = {
  render: (args) => ({
    props: args,
    template: inBothGalaxyLooks(`<app-ranking-places [ranking]="ranking" [compact]="true" />`),
  }),
  play: async ({ canvas }) => {
    await expect(canvas.getAllByText('#1,041')).toHaveLength(2);
    await expect(canvas.queryByText(/players$/)).toBeNull();
  },
};
