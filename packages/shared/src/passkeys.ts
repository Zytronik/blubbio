import type {
  AuthenticationResponseJSON,
  PublicKeyCredentialCreationOptionsJSON,
  PublicKeyCredentialRequestOptionsJSON,
  RegistrationResponseJSON,
} from '@simplewebauthn/browser';
import type { IsoTime } from './units';

export const PASSKEY_NAME_LIMITS = { min: 1, max: 40 } as const;

export interface Passkey {
  id: string;
  name: string;
  createdAt: IsoTime;
  lastUsedAt: IsoTime | null;
}

export interface PasskeyChallenge<Options> {
  token: string;
  options: Options;
}

export type PasskeyAddOptions = PasskeyChallenge<PublicKeyCredentialCreationOptionsJSON>;
export type PasskeySignInOptions = PasskeyChallenge<PublicKeyCredentialRequestOptionsJSON>;

export interface PasskeyAddRequest {
  token: string;
  name: string;
  response: RegistrationResponseJSON;
}

export interface PasskeySignInRequest {
  token: string;
  response: AuthenticationResponseJSON;
}

export interface PasskeyRenameRequest {
  name: string;
}

export function passkeyNameError(name: unknown): string | null {
  const { min, max } = PASSKEY_NAME_LIMITS;
  if (typeof name !== 'string') return 'A passkey needs a name.';
  const length = name.trim().length;
  return length < min || length > max ? `A passkey's name has ${min} to ${max} characters.` : null;
}
