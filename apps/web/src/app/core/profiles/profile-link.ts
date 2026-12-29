import {
  Directive,
  type ElementRef,
  booleanAttribute,
  computed,
  inject,
  input,
} from '@angular/core';
import { MenuSound } from '../audio/menu-sound';
import { OpenProfile } from './open-profile';

@Directive({
  selector: 'a[appProfileLink]',
  hostDirectives: [MenuSound],
  host: {
    '[href]': 'page()',
    '(click)': 'open($event)',
  },
})
export class ProfileLink {
  readonly appProfileLink = input.required<string>();
  readonly picture = input<ElementRef<HTMLElement>>();
  readonly isTheBadge = input(false, { transform: booleanAttribute });

  private readonly preview = inject(OpenProfile);
  protected readonly page = computed(() => `/u/${encodeURIComponent(this.appProfileLink())}`);

  protected open(event: MouseEvent): void {
    this.preview.openOnClick(event, this.appProfileLink(), {
      picture: this.picture()?.nativeElement,
      isTheBadge: this.isTheBadge(),
    });
  }
}
