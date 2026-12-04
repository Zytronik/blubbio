import type { MatchEnd, MatchSnapshot } from '@blubbio/shared';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { MatchSession } from '../../../core/rooms/match-session';
import { MATCH_RECORD, MATCH_SNAPSHOT } from '../../../../stories/sample-data';
import { storyApp } from '../../../../stories/story-app';
import { VersusView } from './versus-view';

interface Args {
  end: MatchEnd | null;
  canEnd: boolean;
  snapshot: MatchSnapshot;
}

const meta: Meta<Args> = {
  title: 'Pages/Room/Versus view',
  decorators: [storyApp({ session: 'user', socket: { 'clock:sync': 0 } })],
  parameters: { layout: 'fullscreen' },
  args: { end: null, canEnd: false, snapshot: MATCH_SNAPSHOT },
  render: ({ end, canEnd, snapshot }) => {
    const session = new MatchSession(snapshot, 0, () => undefined);
    if (end) session.stop();
    return {
      moduleMetadata: { imports: [VersusView] },
      props: { session, end, canEnd, usernames: ['Zytronik', 'Guest-a8b3cd'] },
      template: `<app-versus-view [session]="session" [end]="end" [canEnd]="canEnd" [usernames]="usernames" />`,
    };
  },
};
export default meta;

type Story = StoryObj<Args>;

// Plays with the default controls: arrow keys to aim, space to shoot.
export const Playing: Story = {};
export const Countdown: Story = {
  args: { snapshot: { start: { ...MATCH_SNAPSHOT.start, startsAt: 3000 }, inputs: [] } },
};
// The host, or an admin in the room, can end the game.
export const Host: Story = { args: { canEnd: true } };
export const Won: Story = {
  args: { end: { winner: 0, reason: 'knockout', record: MATCH_RECORD } },
};
export const Lost: Story = {
  args: { end: { winner: 1, reason: 'knockout', record: MATCH_RECORD } },
};
export const OpponentLeft: Story = {
  args: { end: { winner: 0, reason: 'left', record: MATCH_RECORD } },
};
export const EndedByHost: Story = {
  args: { end: { winner: null, reason: 'host', record: MATCH_RECORD } },
};
