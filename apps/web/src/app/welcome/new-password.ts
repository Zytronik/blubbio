import { FormControl } from '@angular/forms';
import { ACCOUNT_FIELD_ERRORS, isValidPassword } from '@blubbio/shared';
import { rule } from '../forms/validators';

export function newPasswordControls(): {
  password: FormControl<string>;
  repeat: FormControl<string>;
} {
  const password = new FormControl('', {
    nonNullable: true,
    validators: rule(isValidPassword, ACCOUNT_FIELD_ERRORS.password),
  });
  const repeat = new FormControl('', {
    nonNullable: true,
    validators: rule<string>(
      (value) => value === password.value,
      ACCOUNT_FIELD_ERRORS.passwordRepeat,
    ),
  });
  password.valueChanges.subscribe(() => repeat.updateValueAndValidity());
  return { password, repeat };
}
