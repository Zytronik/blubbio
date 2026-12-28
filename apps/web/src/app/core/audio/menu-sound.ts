import { Directive, ElementRef, inject, input } from '@angular/core';
import { AudioService } from './audio.service';

@Directive({
  selector: '[appMenuSound]',
  host: {
    '(mouseenter)': 'playOnceItMoves()',
    '(click)': 'audio.play(appMenuSound() === "back" ? "menuBack" : "menuFront")',
  },
})
export class MenuSound {
  readonly appMenuSound = input<'front' | 'back' | ''>('');

  protected readonly audio = inject(AudioService);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly play = (): void => this.audio.play('menuHover');

  protected playOnceItMoves(): void {
    this.element.addEventListener('mousemove', this.play, { once: true });
  }
}
