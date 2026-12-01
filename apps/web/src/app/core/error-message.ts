import { HttpErrorResponse } from '@angular/common/http';
import { isRecord } from '@blubbio/shared';

const FALLBACK = 'Something went wrong.';

/** A message for the player from a failed request; the API's own message when it sent one. */
export function errorMessage(error: unknown): string {
  if (!(error instanceof HttpErrorResponse)) {
    return error instanceof Error && error.message ? error.message : FALLBACK;
  }
  if (error.status === 0 || error.status === 504) return "Can't reach the server. Are you online?";
  const body: unknown = error.error;
  const message = isRecord(body) ? body['message'] : null;
  if (typeof message === 'string') return message;
  if (Array.isArray(message) && message.every((item) => typeof item === 'string')) {
    return message.join(' ');
  }
  return FALLBACK;
}
