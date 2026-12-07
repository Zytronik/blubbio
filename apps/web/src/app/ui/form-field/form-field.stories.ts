import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { FieldControl, FormField } from './form-field';
import { required } from '../../core/forms/validators';

interface FieldArgs {
  label: string;
  hint: string;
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
  args: { label: 'Username', hint: '', value: '', touched: false, disabled: false, pending: false },
  render: (args) => ({
    props: { ...args, control: control(args) },
    template: `
      <app-form-field [label]="label" [hint]="hint" [pending]="pending">
        <input appFieldControl [formControl]="control" />
      </app-form-field>
    `,
  }),
};
export default meta;

type Story = StoryObj<FieldArgs>;

export const Empty: Story = {};
export const WithHint: Story = {
  args: { label: 'Email (optional)', hint: 'Only for support and password resets.' },
};
export const Filled: Story = { args: { value: 'Zytronik' } };
export const Invalid: Story = { args: { touched: true } };
export const Disabled: Story = { args: { value: 'Zytronik', disabled: true } };
export const Pending: Story = { args: { value: 'Zytronik', pending: true } };
