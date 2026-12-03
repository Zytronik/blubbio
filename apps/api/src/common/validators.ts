import {
  ACCOUNT_FIELD_ERRORS,
  MAX_GAME_INPUTS,
  audioError,
  controlsError,
  handlingError,
  isValidEmail,
  isValidGuestName,
  isValidPassword,
  usernameError,
} from '@blubbio/shared';
import { parseInputs } from '@blubbio/game';
import { ValidateBy, type ValidationOptions } from 'class-validator';

type SharedRule = (options?: ValidationOptions) => PropertyDecorator;

/**
 * A decorator around a shared rule, so the API and the web app can't drift apart. `error` gives
 * the message for an invalid value, or `null` when it's fine.
 */
function sharedRule(name: string, error: (value: unknown) => string | null): SharedRule {
  return (options) =>
    ValidateBy(
      {
        name,
        validator: {
          validate: (value) => error(value) === null,
          defaultMessage: (args) => error(args?.value) ?? '',
        },
      },
      options,
    );
}

/** `null` and `undefined` are fine: the field is optional. */
function optional(error: (value: unknown) => string | null): (value: unknown) => string | null {
  return (value) => (value === null || value === undefined ? null : error(value));
}

export const IsUsername = sharedRule('isUsername', (value) =>
  typeof value === 'string' ? usernameError(value) : ACCOUNT_FIELD_ERRORS.username,
);

export const IsPassword = sharedRule('isPassword', (value) =>
  typeof value === 'string' && isValidPassword(value) ? null : ACCOUNT_FIELD_ERRORS.password,
);

/** Empty, `null` or a name shaped like a username */
export const IsGuestNameOrEmpty = sharedRule(
  'isGuestNameOrEmpty',
  optional((value) =>
    typeof value === 'string' && isValidGuestName(value) ? null : ACCOUNT_FIELD_ERRORS.guestName,
  ),
);

/** Empty, `null` or an email address */
export const IsEmailOrEmpty = sharedRule(
  'isEmailOrEmpty',
  optional((value) =>
    typeof value === 'string' && (value.trim() === '' || isValidEmail(value))
      ? null
      : ACCOUNT_FIELD_ERRORS.email,
  ),
);

export const IsHandlingSettings = sharedRule('isHandlingSettings', handlingError);
export const IsControls = sharedRule('isControls', controlsError);
export const IsAudioSettings = sharedRule('isAudioSettings', audioError);

export const IsGameInputs = sharedRule('isGameInputs', (value) =>
  parseInputs(value, MAX_GAME_INPUTS) === null
    ? `Inputs are up to ${MAX_GAME_INPUTS} known actions, in order of time.`
    : null,
);
