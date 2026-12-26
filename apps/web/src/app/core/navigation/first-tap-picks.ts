import { Directive, ElementRef, inject, input, output } from '@angular/core';

@Directive({
  selector: '[appFirstTapPicks]',
  host: {
    '(pointerdown)': 'touch($event)',
    '(pointercancel)': 'forget()',
    '(keydown)': 'forget()',
  },
})
export class FirstTapPicks {
  readonly opensRightAway = input.required<boolean>({ alias: 'appFirstTapPicks' });
  readonly firstTap = output();

  private willPick = false;

  constructor() {
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement.addEventListener(
      'click',
      (event) => this.pickBeforeOpening(event),
      { capture: true },
    );
  }

  protected touch({ pointerType }: PointerEvent): void {
    this.willPick = pointerType === 'touch' && !this.opensRightAway();
  }

  protected forget(): void {
    this.willPick = false;
  }

  private pickBeforeOpening(event: MouseEvent): void {
    if (!this.willPick) return;
    this.willPick = false;
    event.preventDefault();
    event.stopImmediatePropagation();
    this.firstTap.emit();
  }
}
