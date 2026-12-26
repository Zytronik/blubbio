import { ApiError } from './story-app';

let tries = 0;

export function startOver(): void {
  tries = 0;
}

export function failsOnce(then: unknown): () => unknown {
  return () => (tries++ === 0 ? new ApiError(503, 'Back soon.') : then);
}
