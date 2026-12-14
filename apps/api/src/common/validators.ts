import {
  ACCOUNT_FIELD_ERRORS,
  MAX_GAME_INPUTS,
  audioError,
  notificationsError,
  passkeyNameError,
  controlsError,
  handlingError,
  isValidEmail,
  isValidGuestName,
  isValidPassword,
  usernameError,
  bubblesError,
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

export const IsPasskeyName = sharedRule('isPasskeyName', passkeyNameError);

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
export const IsNotificationSettings = sharedRule('isNotificationSettings', notificationsError);
export const IsBubbleColors = sharedRule('isBubbleColors', (value) =>
  value === undefined ? null : bubblesError(value),
);

export const IsRecordedInputs = sharedRule('isRecordedInputs', (value) => {
  const inputs = parseInputs(value, MAX_GAME_INPUTS);
  return inputs.ok ? null : inputs.error;
});
