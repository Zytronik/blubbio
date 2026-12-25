import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, userEvent, within } from 'storybook/test';
import { FEATURE_REQUESTS } from '../../../stories/sample-data';
import { ApiError, PENDING, storyApp } from '../../../stories/story-app';
import { RoadmapPage } from './roadmap-page';

const API = { 'GET roadmap': FEATURE_REQUESTS };

const meta: Meta<RoadmapPage> = {
  title: 'Pages/Roadmap/Page',
  component: RoadmapPage,
  parameters: { layout: 'fullscreen' },
};
export default meta;

type Story = StoryObj<RoadmapPage>;

export const Registered: Story = {
  decorators: [storyApp({ session: 'user', api: API })],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByRole('heading', { name: 'Now' })).toBeInTheDocument();
    await expect(canvas.queryByText('Free-for-all rooms')).toBeInTheDocument();
    await expect(await canvas.findByLabelText('Title')).toBeInTheDocument();
  },
};
export const Guest: Story = {
  decorators: [storyApp({ session: 'guest', api: API })],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      await canvas.findByText('Register to suggest features and vote for them.'),
    ).toBeInTheDocument();
    await expect(
      await canvas.findByRole('button', { name: 'Vote for Replay seek by round' }),
    ).toBeDisabled();
  },
};
export const Admin: Story = {
  decorators: [storyApp({ session: 'admin', api: API })],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findAllByLabelText('Status')).toHaveLength(FEATURE_REQUESTS.length);
    const [remove] = await canvas.findAllByRole('button', { name: 'Delete' });
    if (remove) await userEvent.click(remove);
    await expect(await within(document.body).findByText('Delete request?')).toBeInTheDocument();
  },
};
export const NewestFirst: Story = {
  decorators: [storyApp({ session: 'user', api: API })],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('tab', { name: 'New' }));
  },
};
export const Empty: Story = {
  decorators: [storyApp({ session: 'user', api: { 'GET roadmap': [] } })],
};
export const Loading: Story = {
  decorators: [storyApp({ session: 'user', api: { 'GET roadmap': PENDING } })],
};
export const LoadFailed: Story = {
  decorators: [storyApp({ session: 'user', api: { 'GET roadmap': new ApiError(500, 'Down') } })],
};
export const TitleMissing: Story = {
  decorators: [storyApp({ session: 'user', api: API })],
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'Suggest' }));
    await expect(canvas.getByLabelText('Title')).toBeInvalid();
  },
};
export const Suggesting: Story = {
  decorators: [storyApp({ session: 'user', api: { ...API, 'POST roadmap': PENDING } })],
  play: async ({ canvas }) => {
    await userEvent.type(await canvas.findByLabelText('Title'), 'Spectator chat in rooms');
    const suggest = canvas.getByRole('button', { name: 'Suggest' });
    await userEvent.click(suggest);
    await expect(suggest).toHaveAttribute('aria-busy', 'true');
  },
};
