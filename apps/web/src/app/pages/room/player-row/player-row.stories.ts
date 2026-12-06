import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { FormButton } from '../../../components/form-button/form-button';
import { PlayerRow } from './player-row';

type Args = PlayerRow & { username: string; withActions: boolean };

const meta: Meta<Args> = {
  title: 'Pages/Room/Player row',
  component: PlayerRow,
  decorators: [moduleMetadata({ imports: [FormButton] })],
  args: {
    username: 'Zytronik',
    host: false,
    guest: false,
    you: false,
    connected: true,
    reconnectBy: null,
    seat: 'playing',
    withActions: false,
  },
  render: (args) => ({
    props: args,
    template: `
      <app-player-row
        [host]="host"
        [guest]="guest"
        [you]="you"
        [connected]="connected"
        [seat]="seat"
      >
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
export const WithHostActions: Story = { args: { withActions: true } };
export const Ready: Story = { args: { seat: 'ready' } };
export const Watching: Story = { args: { seat: 'watching' } };
