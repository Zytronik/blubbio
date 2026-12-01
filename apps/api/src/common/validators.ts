import {
  ACCOUNT_FIELD_ERRORS,
  isValidEmail,
  isValidGuestName,
  usernameError,
} from '@blubbio/shared';
import { ValidateBy, type ValidationOptions } from 'class-validator';

/*
 * Decorators around the shared rules, so the API and the web app can't drift apart. Their
 * messages come from the rule itself.
 */

export function IsUsername(options?: ValidationOptions): PropertyDecorator {
  return ValidateBy(
    {
      name: 'isUsername',
      validator: {
        validate: (value: unknown): boolean =>
          typeof value === 'string' && usernameError(value) === null,
        defaultMessage: (args): string =>
          (typeof args?.value === 'string' ? usernameError(args.value) : null) ??
          ACCOUNT_FIELD_ERRORS.username,
      },
    },
    options,
  );
}

/** Empty, `null` or a name shaped like a username */
export function IsGuestNameOrEmpty(options?: ValidationOptions): PropertyDecorator {
  return ValidateBy(
    {
      name: 'isGuestNameOrEmpty',
      validator: {
        validate: (value: unknown): boolean =>
          value === null || value === undefined || (typeof value === 'string' && isValidGuestName(value)),
        defaultMessage: (): string => ACCOUNT_FIELD_ERRORS.guestName,
      },
    },
    options,
  );
}

/** Empty, `null` or an email address */
export function IsEmailOrEmpty(options?: ValidationOptions): PropertyDecorator {
  return ValidateBy(
    {
      name: 'isEmailOrEmpty',
      validator: {
        validate: (value: unknown): boolean =>
          value === null ||
          value === undefined ||
          (typeof value === 'string' && (value.trim() === '' || isValidEmail(value))),
        defaultMessage: (): string => ACCOUNT_FIELD_ERRORS.email,
      },
    },
    options,
  );
}
