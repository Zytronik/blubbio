import { Directive, ElementRef, inject, input } from '@angular/core';
import type { FlyingPart } from './profile-flight';

@Directive({ selector: '[appFliesAs]' })
export class FliesAs {
  readonly appFliesAs = input.required<FlyingPart>();
  readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}
