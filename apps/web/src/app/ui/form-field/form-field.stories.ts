import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { inBothGalaxyLooks } from '../../../stories/galaxy';
import { FieldControl, FormField } from './form-field';
import { required } from '../../core/forms/validators';

interface FieldArgs {
  label: string;
  hint: string;
  placeholder: string;
  value: string;
  touched: boolean;
  disabled: boolean;
  pending: boolean;
}

function control({ value, touched, disabled }: FieldArgs): FormControl<string> {
  const field = new FormControl(value, { nonNullable: true, validators: required() });
  if (touched) field.markAsTouched();
  if (disabled) field.disable();
  return field;
}

const meta: Meta<FieldArgs> = {
  title: 'UI/Form field',
  component: FormField,
  decorators: [moduleMetadata({ imports: [ReactiveFormsModule, FieldControl] })],
  args: {
    label: 'Username',
    hint: '',
    placeholder: '',
    value: '',
    touched: false,
    disabled: false,
    pending: false,
  },
  render: (args) => ({
    props: { ...args, control: control(args) },
    template: `
      <app-form-field [label]="label" [hint]="hint" [pending]="pending">
        <input appFieldControl [formControl]="control" [placeholder]="placeholder" />
      </app-form-field>
    `,
  }),
};
export default meta;

type Story = StoryObj<FieldArgs>;

export const Empty: Story = {};
export const WithHint: Story = {
  args: { label: 'Email (optional)', hint: 'For password resets.' },
};
export const WithPlaceholder: Story = { args: { label: 'Room code', placeholder: 'K47HQ2' } };
export const Filled: Story = { args: { value: 'Zytronik' } };
export const Invalid: Story = { args: { touched: true } };
export const Disabled: Story = { args: { value: 'Zytronik', disabled: true } };
export const Pending: Story = { args: { value: 'Zytronik', pending: true } };
export const InTheGalaxy: Story = {
  render: (args) => ({
    props: {
      empty: control(args),
      filled: control({ ...args, value: 'Zytronik' }),
      invalid: control({ ...args, touched: true }),
      disabled: control({ ...args, value: 'Zytronik', disabled: true }),
    },
    template: inBothGalaxyLooks(`
      <app-form-field label="Empty" hint="A hint."><input appFieldControl [formControl]="empty" /></app-form-field>
      <app-form-field label="With a placeholder"><input appFieldControl [formControl]="empty" placeholder="K47HQ2" /></app-form-field>
      <app-form-field label="Filled"><input appFieldControl [formControl]="filled" /></app-form-field>
      <app-form-field label="Invalid"><input appFieldControl [formControl]="invalid" /></app-form-field>
      <app-form-field label="Pending" [pending]="true"><input appFieldControl [formControl]="filled" /></app-form-field>
      <app-form-field label="Disabled"><input appFieldControl [formControl]="disabled" /></app-form-field>
    `),
  }),
};
