import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { FormButton } from '../form-button/form-button';
import { AUTH_STYLES, AuthPanel } from './auth-panel';

const meta: Meta<AuthPanel> = {
  title: 'Components/Auth panel',
  component: AuthPanel,
  decorators: [moduleMetadata({ imports: [FormButton] })],
  parameters: { layout: 'fullscreen' },
  args: { title: 'Welcome!' },
  render: (args) => ({
    props: { ...args, styles: AUTH_STYLES },
    template: `
      <app-auth-panel [title]="title">
        <p [class]="styles.text">Enter your username to log in or to claim it.</p>
        <button type="button" appButton [block]="true">Continue</button>
      </app-auth-panel>
    `,
  }),
};
export default meta;

type Story = StoryObj<AuthPanel>;

export const WithContent: Story = {};
