import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { FormButton } from '../forms/form-button';
import { PlayerRow } from './player-row';

type Args = PlayerRow & { username: string; withActions: boolean };

const meta: Meta<Args> = {
  title: 'UI/Player row',
  component: PlayerRow,
  decorators: [moduleMetadata({ imports: [FormButton] })],
  args: {
    username: 'Zytronik',
    host: false,
    guest: false,
    you: false,
    connected: true,
    withActions: false,
  },
  render: (args) => ({
    props: args,
    template: `
      <app-player-row [host]="host" [guest]="guest" [you]="you" [connected]="connected">
        <span name>{{ username }}</span>
        @if (withActions) {
          <button type="button" appButton tone="ghost" size="sm">Make host</button>
          <button type="button" appButton tone="secondary" size="sm">Kick</button>
        }
      </app-player-row>
    `,
  }),
};
export default meta;

type Story = StoryObj<Args>;

export const Player: Story = {};
export const HostAndYou: Story = { args: { host: true, you: true } };
export const Guest: Story = { args: { username: 'Guest-x7k2pq', guest: true } };
export const Reconnecting: Story = { args: { connected: false } };
/** As the host sees other players */
export const WithHostActions: Story = { args: { withActions: true } };
