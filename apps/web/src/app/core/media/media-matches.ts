import { DestroyRef, type Signal, inject, signal } from '@angular/core';

export function mediaMatches(query: string): Signal<boolean> {
  const media = matchMedia(query);
  const matches = signal(media.matches);
  const update = (): void => matches.set(media.matches);
  media.addEventListener('change', update);
  inject(DestroyRef).onDestroy(() => media.removeEventListener('change', update));
  return matches.asReadonly();
}
