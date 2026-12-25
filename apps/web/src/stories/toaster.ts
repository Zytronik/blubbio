import { componentWrapperDecorator, moduleMetadata } from '@storybook/angular-vite';
import { Toaster } from '../app/features/toaster/toaster';

export const withToaster = [
  componentWrapperDecorator((story) => `${story}<app-toaster />`),
  moduleMetadata({ imports: [Toaster] }),
];
