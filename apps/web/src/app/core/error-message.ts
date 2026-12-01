import { HttpErrorResponse } from '@angular/common/http';
import { isRecord } from '@blubbio/shared';

const FALLBACK = 'Something went wrong.';

function isUnreachable(error: unknown): boolean {
  return error instanceof HttpErrorResponse && (error.status === 0 || error.status === 504);
}

/** A message for the player from a failed request; the API's own message when it sent one. */
export function errorMessage(error: unknown): string {
  if (error instanceof Error && !(error instanceof HttpErrorResponse) && error.message)
    return error.message;
  if (!(error instanceof HttpErrorResponse)) return FALLBACK;
  if (isUnreachable(error)) return "Can't reach the server. Are you online?";
  const body: unknown = error.error;
  if (!isRecord(body)) return FALLBACK;
  const message = body['message'];
  if (typeof message === 'string') return message;
  if (Array.isArray(message) && message.every((item) => typeof item === 'string')) {
    return message.join(' ');
  }
  return FALLBACK;
}
