import { ChangeDetectionStrategy, Component } from '@angular/core';
import { css } from 'styled-system/css';
import { GOES_FIRST } from '../../core/galaxy/galaxy-page';

const letter = css.raw({
  display: 'inline-block',
  animationStyle: 'clash',
  layerStyle: 'floating',
  after: 750,
});

@Component({
  selector: 'app-versus-sign',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true', '[class]': 'styles.tilted' },
  template: `
    <div [class]="styles.versus">
      <span [class]="styles.v">V</span><span [class]="styles.s">S</span>
    </div>
  `,
})
export class VersusSign {
  protected readonly styles = {
    tilted: css({ display: 'block', pos: 'relative', zIndex: 'raised', rotate: '-8deg' }),
    versus: css(GOES_FIRST, {
      whiteSpace: 'nowrap',
      textStyle: { base: 'galaxy.heading', _wide: 'galaxy.page' },
    }),
    v: css(letter, {
      '--way': '-1',
      '--float-to': '0 calc(var(--stage) * -6)',
      '--float-tilt': '-4deg',
      '--float-time': '3.4s',
    }),
    s: css(letter, {
      '--way': '1',
      '--float-to': '0 calc(var(--stage) * 6)',
      '--float-tilt': '5deg',
      '--float-time': '4.1s',
    }),
  };
}
