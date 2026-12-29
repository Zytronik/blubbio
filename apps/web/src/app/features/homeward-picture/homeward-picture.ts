import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  inject,
  input,
} from '@angular/core';
import { css } from 'styled-system/css';
import { flyTo } from '../../core/motion/fly';
import { ProfileFlight, type Homecoming } from '../../core/profiles/profile-flight';
import { Avatar } from '../../ui/avatar/avatar';

const root = css.raw({
  pos: 'fixed',
  zIndex: 'overlay',
  aspectRatio: 'round',
  pointerEvents: 'none',
});

@Component({
  selector: 'app-homeward-picture',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Avatar],
  host: {
    'aria-hidden': 'true',
    '[class]': 'homecoming().toTheBadge ? styles.landing : styles.vanishing',
    '[style.left.px]': 'homecoming().from.x - homecoming().from.size / 2',
    '[style.top.px]': 'homecoming().from.y - homecoming().from.size / 2',
    '[style.width.px]': 'homecoming().from.size',
  },
  template: `<app-avatar [url]="homecoming().avatarUrl" size="planet" />`,
})
export class HomewardPicture {
  readonly homecoming = input.required<Homecoming>();

  protected readonly styles = {
    landing: css(root),
    vanishing: css(root, { animation: 'fadeOutLast' }),
  };

  constructor() {
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const flight = inject(ProfileFlight);
    afterNextRender(() => {
      const homecoming = this.homecoming();
      void flyTo(element, homecoming.spot).then(() => flight.landed(homecoming));
    });
  }
}
