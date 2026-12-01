import type { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/*
 * Every validator here answers with the message to show, so `FormField` can display it without
 * knowing the rule (see `errorText`).
 */

/** Empty strings (also only spaces) and `null` count as missing. */
export function required(message = 'Please fill this in.'): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const value: unknown = control.value;
    const empty = value === null || (typeof value === 'string' && value.trim().length === 0);
    return empty ? { required: message } : null;
  };
}

export function rule<T>(isValid: (value: T) => boolean, message: string): ValidatorFn {
  return (control: AbstractControl<T>): ValidationErrors | null =>
    isValid(control.value) ? null : { rule: message };
}

/** Like `rule`, for checks that pick their own message (or `null` when the value is fine). */
export function ruleWithMessage<T>(error: (value: T) => string | null): ValidatorFn {
  return (control: AbstractControl<T>): ValidationErrors | null => {
    const message = error(control.value);
    return message === null ? null : { rule: message };
  };
}

/** The first message a validator above gave. */
export function errorText(errors: ValidationErrors | null): string | null {
  if (!errors) return null;
  for (const value of Object.values(errors) as unknown[]) {
    if (typeof value === 'string') return value;
  }
  // Angular's own validators (e.g. `Validators.min`) only say which rule failed.
  return 'Invalid input.';
}

/** On submit: shows every field's error and tells whether the form can be sent. */
export function checkForm(form: AbstractControl): boolean {
  form.markAllAsTouched();
  return form.valid;
}
