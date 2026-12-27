import type { Signal } from '@angular/core';

export abstract class EnterAction {
  abstract readonly does: Signal<string | null>;
  abstract press(): void;
}
