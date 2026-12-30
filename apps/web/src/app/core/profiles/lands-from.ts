import { Directive, ElementRef, afterRenderEffect, inject, input } from '@angular/core';
import { type Pose, flyFrom } from '../motion/fly';

@Directive({ selector: '[appLandsFrom]' })
export class LandsFrom {
  readonly appLandsFrom = input.required<Pose | null>();
  readonly depth = input(0);

  constructor() {
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterRenderEffect(() => {
      const from = this.appLandsFrom();
      if (from) flyFrom(element, from, this.depth());
    });
  }
}
