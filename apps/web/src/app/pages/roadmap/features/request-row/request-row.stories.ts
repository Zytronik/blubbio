import type { Meta, StoryObj } from '@storybook/angular-vite';
import { FEATURE_REQUESTS } from '../../../../../stories/sample-data';
import { storyApp } from '../../../../../stories/story-app';
import { RequestRow } from './request-row';

const [, , , REVIEWED = FEATURE_REQUESTS[0], OPEN = FEATURE_REQUESTS[0]] = FEATURE_REQUESTS;

const meta: Meta<RequestRow> = {
  title: 'Pages/Roadmap/Features/Request row',
  component: RequestRow,
  decorators: [storyApp({ session: 'user' })],
  args: { request: OPEN, now: Date.now(), canVote: true, managing: false, pending: false },
};
export default meta;

type Story = StoryObj<RequestRow>;

export const Open: Story = {};
export const VotedAndReviewed: Story = { args: { request: REVIEWED } };
export const Guest: Story = { args: { canVote: false } };
export const Managing: Story = { args: { managing: true } };
export const Pending: Story = { args: { pending: true } };
