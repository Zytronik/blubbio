import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { css } from 'styled-system/css';
import { Ball } from '../../ui/ball/ball';

const RINGS = [
  { radius: 205, strength: 0.24 },
  { radius: 290, strength: 0.16 },
  { radius: 378, strength: 0.1 },
] as const;

const radar = css.raw({
  display: { base: 'none', _wide: 'block' },
  pos: 'absolute',
  inset: '0',
  scale: '4.75',
  transitionProperty: 'opacity',
  transitionDuration: 'flight',
  transitionTimingFunction: 'flight',
});

@Component({
  selector: 'app-signal-station',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Ball],
  host: { 'aria-hidden': 'true', '[class]': 'styles.root' },
  template: `
    <div [class]="open() ? styles.radar : styles.radarOff">
      <div [class]="styles.sweep"></div>
      <svg viewBox="-380 -380 760 760" [class]="styles.rings">
        @for (ring of rings; track ring.radius) {
          <circle [attr.r]="ring.radius" [attr.stroke-opacity]="ring.strength" stroke-width="3" />
        }
      </svg>
    </div>
    <svg viewBox="-80 -80 160 160" [class]="styles.rings">
      <circle
        r="125"
        [attr.stroke-width]="open() ? 3 : 8"
        [attr.stroke-opacity]="open() ? 0.34 : 0.6"
      />
    </svg>
    <div [class]="styles.planet"><app-ball /></div>
    <div [class]="styles.orbit">
      <div [class]="styles.moon"><app-ball /></div>
    </div>
  `,
})
export class SignalStation {
  readonly open = input.required<boolean>();
  protected readonly rings = RINGS;

  protected readonly styles = {
    root: css({
      '--planet': '{colors.mode.notifications}',
      display: 'block',
      pos: 'relative',
      w: 'full',
      h: 'full',
      color: '[var(--planet)]',
    }),
    radar: css(radar),
    radarOff: css(radar, { opacity: 'hidden' }),
    rings: css({
      pos: 'absolute',
      inset: '0',
      w: 'full',
      h: 'full',
      overflow: 'visible',
      fill: 'none',
      stroke: '[var(--planet)]',
    }),
    sweep: css({
      '--turn': '9s',
      pos: 'absolute',
      inset: '0',
      rounded: 'full',
      opacity: 'glow',
      bgImage: '[conic-gradient(var(--planet), transparent 18%)]',
      animationStyle: 'turn',
      animationDirection: 'reverse',
    }),
    planet: css({
      '--float-time': '7s',
      '--float-to': '0 calc(var(--stage) * -10)',
      pos: 'relative',
      w: 'full',
      h: 'full',
      animationStyle: 'drift',
      layerStyle: 'floating',
    }),
    orbit: css({
      '--turn': '14s',
      pos: 'absolute',
      inset: '0',
      scale: '1.5',
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'flex-start',
      animationStyle: 'turn',
    }),
    moon: css({ w: '1/12', aspectRatio: 'round', color: 'sky.star' }),
  };
}
