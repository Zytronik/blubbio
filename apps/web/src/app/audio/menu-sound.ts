import { Directive, inject, input } from '@angular/core';
import { AudioService } from './audio.service';

/** Menu sounds on a link or button: on hover, and forwards or back on click. */
@Directive({
  selector: '[appMenuSound]',
  host: {
    '(mouseenter)': 'audio.play("menuHover")',
    '(click)': 'audio.play(appMenuSound() === "back" ? "menuBack" : "menuFront")',
  },
})
export class MenuSound {
  readonly appMenuSound = input<'front' | 'back' | ''>('');

  protected readonly audio = inject(AudioService);
}
