import { type ResourceRef, type Signal, linkedSignal } from '@angular/core';
import { loaded } from './loaded';

export function lastLoaded<T>(source: ResourceRef<T | undefined>): Signal<T | undefined> {
  return linkedSignal<T | undefined, T | undefined>({
    source: () => loaded(source),
    computation: (now, before) => now ?? before?.value,
  });
}
