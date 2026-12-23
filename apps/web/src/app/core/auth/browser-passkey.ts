import { computed, signal } from '@angular/core';
import { type AuthenticationResponseJSON, base64URLStringToBuffer } from '@simplewebauthn/browser';
import { isRecord, parserFrom } from '@blubbio/shared';

const LINK_START = 'blubbio://passkey#';
const LINK_EVENT = 'blubbio:link';

const waiting = signal<AbortController | null>(null);

export const waitingForBrowser = computed(() => waiting() !== null);

const parseAnswer = parserFrom<AuthenticationResponseJSON>(
  (value) =>
    isRecord(value) && typeof value['id'] === 'string' && isRecord(value['response'])
      ? null
      : "This isn't a passkey's answer.",
  {
    id: true,
    rawId: true,
    response: true,
    authenticatorAttachment: true,
    clientExtensionResults: true,
    type: true,
  },
);

export function answerLink(answer: AuthenticationResponseJSON): string {
  return LINK_START + encodeURIComponent(JSON.stringify(answer));
}

function answeredChallenge({ response }: AuthenticationResponseJSON): unknown {
  const bytes = base64URLStringToBuffer(response.clientDataJSON);
  const clientData: unknown = JSON.parse(new TextDecoder().decode(bytes));
  return isRecord(clientData) ? clientData['challenge'] : null;
}

function answerTo(challenge: string, link: unknown): AuthenticationResponseJSON | null {
  if (typeof link !== 'string' || !link.startsWith(LINK_START)) return null;
  try {
    const answer = parseAnswer(JSON.parse(decodeURIComponent(link.slice(LINK_START.length))));
    return answer.ok && answeredChallenge(answer.value) === challenge ? answer.value : null;
  } catch {
    return null;
  }
}

export function passkeysInBrowser(): boolean {
  return navigator.userAgent.includes('PasskeysInBrowser');
}

export function stopWaitingForBrowser(): void {
  waiting()?.abort(new DOMException('The app stopped waiting.', 'AbortError'));
  waiting.set(null);
}

export function usePasskeyInBrowser(challenge: string): Promise<AuthenticationResponseJSON> {
  stopWaitingForBrowser();
  const attempt = new AbortController();
  waiting.set(attempt);
  return new Promise((resolve, reject) => {
    attempt.signal.addEventListener('abort', () => reject(attempt.signal.reason as DOMException));
    window.addEventListener(
      LINK_EVENT,
      (event) => {
        const answer = answerTo(challenge, event instanceof CustomEvent ? event.detail : null);
        if (answer === null) return;
        resolve(answer);
        stopWaitingForBrowser();
      },
      { signal: attempt.signal },
    );
    window.open(`/app-passkey?challenge=${encodeURIComponent(challenge)}`);
  });
}
