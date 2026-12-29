import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, userEvent, within } from 'storybook/test';
import { css } from 'styled-system/css';
import { ON_A_PHONE, ON_A_TABLET } from '../../../../../stories/galaxy';
import type { Ranking } from '../../../../ui/ranking-places/ranking-places';
import { ModeTabs } from './mode-tabs';

const space = css({ p: 'gutter', bg: 'bg.canvas', color: 'fg.default' });

const ranking = (globalPlace: number, nationalPlace: number): Ranking => ({
  globalPlace,
  nationalPlace,
  players: 1284,
  nationalPlayers: 61,
  country: 'CH',
});

const meta: Meta<ModeTabs> = {
  title: 'Pages/Profile/Features/Mode tabs',
  component: ModeTabs,
  args: {
    selected: 'ranked',
    rankings: {
      ranked: ranking(214, 12),
      sprint: ranking(4, 1),
      highscore: ranking(1103, 87),
      survival: null,
    },
  },
  render: (args) => ({
    props: { ...args, space },
    template: `
      <div data-galaxy [class]="space">
        <app-mode-tabs [rankings]="rankings" [arrivesFrom]="arrivesFrom" [(selected)]="selected" />
      </div>
    `,
  }),
};
export default meta;

type Story = StoryObj<ModeTabs>;

export const Ranked: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('tab', { name: /^Ranked\s*Global\s*#214\s*Switzerland\s*#12$/ }),
    ).toBeInTheDocument();
  },
};
export const Survival: Story = { args: { selected: 'survival' } };
export const NothingPlayed: Story = {
  args: { rankings: { ranked: null, sprint: null, highscore: null, survival: null } },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByText('Not played')).toHaveLength(4);
  },
};
export const RankLost: Story = {
  args: {
    rankings: {
      ranked: { ...ranking(1, 1), globalPlace: null, nationalPlace: null },
      sprint: ranking(4, 1),
      highscore: null,
      survival: null,
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('tab', { name: /^Ranked\s*Unranked/ })).toBeInTheDocument();
  },
};
export const WithoutACountry: Story = {
  args: {
    rankings: {
      ranked: { ...ranking(214, 12), country: null, nationalPlace: null, nationalPlayers: null },
      sprint: null,
      highscore: null,
      survival: null,
    },
  },
};
export const Loading: Story = {
  args: { rankings: null, selected: null },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('tab')).toHaveLength(4);
    await expect(canvas.queryByRole('tab', { selected: true })).toBeNull();
    await expect(canvas.queryByText('Not played')).toBeNull();
  },
};
export const PickedWhileLoading: Story = {
  args: { rankings: null, selected: null },
  play: async ({ canvas }) => {
    const sprint = canvas.getByRole('tab', { name: 'Sprint' });
    await userEvent.click(sprint);
    await expect(sprint).toHaveAttribute('aria-selected', 'true');
  },
};
export const ArrivingFromThePreview: Story = {
  args: {
    arrivesFrom: new Map([
      ['ranked', { x: 500, y: 300, size: 90, rotate: '0deg' }],
      ['sprint', { x: 700, y: 300, size: 90, rotate: '0deg' }],
      ['highscore', { x: 500, y: 460, size: 90, rotate: '0deg' }],
      ['survival', { x: 700, y: 460, size: 90, rotate: '0deg' }],
    ]),
  },
};
export const WithTheArrowKeys: Story = {
  play: async ({ canvas }) => {
    canvas.getByRole('tab', { name: /^Ranked/ }).focus();
    await userEvent.keyboard('{ArrowLeft}');
    const survival = canvas.getByRole('tab', { name: /^Survival/ });
    await expect(survival).toHaveFocus();
    await expect(survival).toHaveAttribute('aria-selected', 'true');
    await userEvent.keyboard('{ArrowRight}');
    await expect(canvas.getByRole('tab', { name: /^Ranked/ })).toHaveFocus();
  },
};
export const OnATablet: Story = {
  globals: ON_A_TABLET,
  play: async ({ canvas }) => {
    const survival = canvas.getByRole('tab', { name: /^Survival/ });
    const planet = survival.querySelector('app-planet')!.getBoundingClientRect();
    const name = within(survival).getByText('Survival').getBoundingClientRect();
    await expect(name.top).toBeGreaterThanOrEqual(planet.bottom);
  },
};
export const OnAPhone: Story = { globals: ON_A_PHONE };
