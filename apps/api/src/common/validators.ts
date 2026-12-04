import {
  ACCOUNT_FIELD_ERRORS,
  MAX_GAME_INPUTS,
  audioError,
  controlsError,
  gameConfigError,
  gameSettingsError,
  handlingError,
  isValidEmail,
  isValidGuestName,
  isValidPassword,
  usernameError,
} from '@blubbio/shared';
import { parseInputs } from '@blubbio/game';
import { ValidateBy, type ValidationOptions } from 'class-validator';

type SharedRule = (options?: ValidationOptions) => PropertyDecorator;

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

function optional(error: (value: unknown) => string | null): (value: unknown) => string | null {
  return (value) => (value === null || value === undefined ? null : error(value));
}

export const IsUsername = sharedRule('isUsername', (value) =>
  typeof value === 'string' ? usernameError(value) : ACCOUNT_FIELD_ERRORS.username,
);

export const IsPassword = sharedRule('isPassword', (value) =>
  typeof value === 'string' && isValidPassword(value) ? null : ACCOUNT_FIELD_ERRORS.password,
);

export const IsGuestNameOrEmpty = sharedRule(
  'isGuestNameOrEmpty',
  optional((value) =>
    typeof value === 'string' && isValidGuestName(value) ? null : ACCOUNT_FIELD_ERRORS.guestName,
  ),
);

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

export const IsPlayerInputs = sharedRule('isPlayerInputs', (value) =>
  parseInputs(value, MAX_GAME_INPUTS) === null
    ? `Inputs are up to ${MAX_GAME_INPUTS} of the player's own actions, in order of time.`
    : null,
);

export const IsGameSettings = sharedRule('isGameSettings', (value) => gameSettingsError(value));

// The whole object, since a mode's overrides only make sense on top of the general settings
export function IsGameConfig(options?: ValidationOptions): PropertyDecorator {
  return ValidateBy(
    {
      name: 'isGameConfig',
      validator: {
        validate: (_, args) => gameConfigError(args?.object) === null,
        defaultMessage: (args) => gameConfigError(args?.object) ?? '',
      },
    },
    options,
  );
}
