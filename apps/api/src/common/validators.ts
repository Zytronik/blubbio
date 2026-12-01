import {
  ACCOUNT_FIELD_ERRORS,
  audioError,
  controlsError,
  handlingError,
  isValidEmail,
  isValidGuestName,
  isValidPassword,
  usernameError,
} from '@blubbio/shared';
import { ValidateBy, type ValidationOptions } from 'class-validator';

type SharedRule = (options?: ValidationOptions) => PropertyDecorator;

/** A decorator around a shared rule, so the API and the web app can't drift apart. */
function sharedRule(
  name: string,
  isValid: (value: unknown) => boolean,
  message: (value: unknown) => string,
): SharedRule {
  return (options) =>
    ValidateBy(
      { name, validator: { validate: isValid, defaultMessage: (args) => message(args?.value) } },
      options,
    );
}

export const IsUsername = sharedRule(
  'isUsername',
  (value) => typeof value === 'string' && usernameError(value) === null,
  (value) =>
    (typeof value === 'string' ? usernameError(value) : null) ?? ACCOUNT_FIELD_ERRORS.username,
);

export const IsPassword = sharedRule(
  'isPassword',
  (value) => typeof value === 'string' && isValidPassword(value),
  () => ACCOUNT_FIELD_ERRORS.password,
);

/** Empty, `null` or a name shaped like a username */
export const IsGuestNameOrEmpty = sharedRule(
  'isGuestNameOrEmpty',
  (value) =>
    value === null ||
    value === undefined ||
    (typeof value === 'string' && isValidGuestName(value)),
  () => ACCOUNT_FIELD_ERRORS.guestName,
);

/** Empty, `null` or an email address */
export const IsEmailOrEmpty = sharedRule(
  'isEmailOrEmpty',
  (value) =>
    value === null ||
    value === undefined ||
    (typeof value === 'string' && (value.trim() === '' || isValidEmail(value))),
  () => ACCOUNT_FIELD_ERRORS.email,
);

/** For shared rules that return their message, or `null` when the value is fine */
function fromError(name: string, error: (value: unknown) => string | null): SharedRule {
  return sharedRule(
    name,
    (value) => error(value) === null,
    (value) => error(value) ?? '',
  );
}

export const IsHandlingSettings = fromError('isHandlingSettings', handlingError);
export const IsControls = fromError('isControls', controlsError);
export const IsAudioSettings = fromError('isAudioSettings', audioError);
