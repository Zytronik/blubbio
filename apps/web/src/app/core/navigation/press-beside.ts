import { ElementRef, inject } from '@angular/core';

export function whenPressedBeside(close: () => void): void {
  const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  let startedBeside = false;
  host.addEventListener('pointerdown', ({ target }) => (startedBeside = target === host));
  host.addEventListener('click', ({ target }) => {
    if (startedBeside && target === host) close();
  });
}
