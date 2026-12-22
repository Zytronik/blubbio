import {
  type AuthenticationResponseJSON,
  type PublicKeyCredentialCreationOptionsJSON,
  type PublicKeyCredentialRequestOptionsJSON,
  type RegistrationResponseJSON,
  WebAuthnAbortService,
  browserSupportsWebAuthn,
  browserSupportsWebAuthnAutofill,
  startAuthentication,
  startRegistration,
} from '@simplewebauthn/browser';
import { isMacDesktopApp } from '../desktop/desktop-app';

export function passkeysWork(): boolean {
  const macOsRefusesUnsignedApps = isMacDesktopApp();
  return browserSupportsWebAuthn() && !macOsRefusesUnsignedApps;
}

export async function passkeyAutofillWorks(): Promise<boolean> {
  return passkeysWork() && (await browserSupportsWebAuthnAutofill());
}

export function createPasskey(
  options: PublicKeyCredentialCreationOptionsJSON,
): Promise<RegistrationResponseJSON> {
  return startRegistration({ optionsJSON: options });
}

export function usePasskey(
  options: PublicKeyCredentialRequestOptionsJSON,
  autofill: boolean,
): Promise<AuthenticationResponseJSON> {
  return startAuthentication({ optionsJSON: options, useBrowserAutofill: autofill });
}

export function stopPasskeyPrompt(): void {
  WebAuthnAbortService.cancelCeremony();
}

export function promptDismissed(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const code: unknown = Reflect.get(error, 'code');
  return (
    error.name === 'NotAllowedError' ||
    error.name === 'AbortError' ||
    code === 'ERROR_CEREMONY_ABORTED'
  );
}
