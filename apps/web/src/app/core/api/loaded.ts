import type { ResourceRef } from '@angular/core';

export function loaded<T>(source: ResourceRef<T | undefined>): T | undefined {
  return source.hasValue() ? source.value() : undefined;
}
