import type { Meta, StoryObj } from '@storybook/angular-vite';
import { ImageField } from './image-field';

/** Drawn inline: stories never load pictures from the network. */
function sample(width: number, height: number): string {
  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">`,
    '<linearGradient id="g"><stop offset="0" stop-color="#0ca789"/>',
    '<stop offset="1" stop-color="#812151"/></linearGradient>',
    '<rect width="100%" height="100%" fill="url(#g)"/></svg>',
  ].join('');
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

const meta: Meta<ImageField> = {
  title: 'Forms/Image',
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
export const WithImage: Story = { args: { url: sample(96, 96) } };
export const Uploading: Story = { args: { url: sample(96, 96), pending: true } };
export const WideBanner: Story = {
  args: { label: 'Banner', shape: 'wide', url: sample(1920, 170) },
};
