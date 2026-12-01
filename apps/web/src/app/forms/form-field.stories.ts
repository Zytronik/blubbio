import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { FieldControl, FormField } from './form-field';
import { required } from './validators';

interface FieldArgs {
  label: string;
  hint: string;
  value: string;
  touched: boolean;
}

function control({ value, touched }: FieldArgs): FormControl<string> {
  const field = new FormControl(value, { nonNullable: true, validators: required() });
  if (touched) field.markAsTouched();
  return field;
}

const meta: Meta<FieldArgs> = {
  title: 'Forms/Field',
  component: FormField,
  decorators: [moduleMetadata({ imports: [ReactiveFormsModule, FieldControl] })],
  args: { label: 'Username', hint: '', value: '', touched: false },
  render: (args) => ({
    props: { ...args, control: control(args) },
    template: `
      <app-form-field [label]="label" [hint]="hint">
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
/** The error shows once the field was touched. */
export const Invalid: Story = { args: { touched: true } };
