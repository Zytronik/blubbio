import type { Meta, StoryObj } from '@storybook/angular-vite';
import { sampleImage } from '../../../../../stories/sample-image';
import { DEFAULT_AVATAR } from '../../../../core/profiles/default-images';
import { ImageField } from './image-field';

const meta: Meta<ImageField> = {
  title: 'Pages/Settings/Features/Image field',
  component: ImageField,
  args: {
    label: 'Profile picture',
    hint: 'JPEG, PNG or WebP, up to 2 MB.',
    shape: 'round',
    url: null,
    pending: false,
  },
};
export default meta;

type Story = StoryObj<ImageField>;

export const Empty: Story = {};
// No picture yet: the one everyone without their own gets
export const WithDefault: Story = { args: { placeholder: DEFAULT_AVATAR } };
export const WithImage: Story = { args: { url: sampleImage(96, 96, '#0ca789', '#812151') } };
export const Uploading: Story = {
  args: { url: sampleImage(96, 96, '#0ca789', '#812151'), pending: true },
};
export const WideBanner: Story = {
  args: { label: 'Banner', shape: 'wide', url: sampleImage(1920, 170, '#0ca789', '#812151') },
};
