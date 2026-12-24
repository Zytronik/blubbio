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
import { isDesktopApp, isWindowsDesktopApp } from '../desktop/desktop-app';
import { passkeysInBrowser, stopWaitingForBrowser, usePasskeyInBrowser } from './browser-passkey';

export const PASSKEY_FAILED = "The passkey didn't work";

export function passkeysWork(): boolean {
  const canAskForPasskeys = !isDesktopApp() || isWindowsDesktopApp();
  return browserSupportsWebAuthn() && canAskForPasskeys;
}

export function passkeySignInWorks(): boolean {
  return passkeysWork() || passkeysInBrowser();
}

export async function passkeyAutofillWorks(): Promise<boolean> {
  const electronOpensAWindowInstead = isDesktopApp();
  return (
    passkeysWork() && !electronOpensAWindowInstead && (await browserSupportsWebAuthnAutofill())
  );
}

function promptDismissed(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const code: unknown = Reflect.get(error, 'code');
  return (
    error.name === 'NotAllowedError' ||
    error.name === 'AbortError' ||
    code === 'ERROR_CEREMONY_ABORTED'
  );
}

async function nullIfDismissed<T>(answer: Promise<T>): Promise<T | null> {
  try {
    return await answer;
  } catch (error: unknown) {
    if (promptDismissed(error)) return null;
    throw error;
  }
}

export function createPasskey(
  options: PublicKeyCredentialCreationOptionsJSON,
): Promise<RegistrationResponseJSON | null> {
  return nullIfDismissed(startRegistration({ optionsJSON: options }));
}

export function usePasskey(
  options: PublicKeyCredentialRequestOptionsJSON,
  autofill: boolean,
): Promise<AuthenticationResponseJSON | null> {
  return nullIfDismissed(
    passkeysInBrowser()
      ? usePasskeyInBrowser(options.challenge)
      : startAuthentication({ optionsJSON: options, useBrowserAutofill: autofill }),
  );
}

export function stopPasskeyPrompt(): void {
  stopWaitingForBrowser();
  WebAuthnAbortService.cancelCeremony();
}
