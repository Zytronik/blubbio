import { Directive, computed, inject, input } from '@angular/core';
import { MenuSound } from '../audio/menu-sound';
import { OpenProfile } from './open-profile';

@Directive({
  selector: 'a[appProfileLink]',
  hostDirectives: [MenuSound],
  host: {
    '[href]': 'page()',
    '(click)': 'preview.openOnClick($event, appProfileLink())',
  },
})
export class ProfileLink {
  readonly appProfileLink = input.required<string>();

  protected readonly preview = inject(OpenProfile);
  protected readonly page = computed(() => `/u/${encodeURIComponent(this.appProfileLink())}`);
}
