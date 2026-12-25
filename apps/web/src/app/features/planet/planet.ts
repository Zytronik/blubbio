import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { css, cx } from 'styled-system/css';
import type { PlanetName } from '../../core/galaxy/galaxy';
import { Ball } from '../../ui/ball/ball';

const STRIPES = [-6, 12, 30, 48, 66, 84, 102];

@Component({
  selector: 'app-planet',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Ball],
  host: { '[class]': 'root()', 'aria-hidden': 'true' },
  template: `
    <svg viewBox="0 0 100 100" [class]="styles.around">
      <g [class]="picked() ? styles.shown : styles.hidden">
        <circle cx="50" cy="50" r="64" [class]="styles.glow" />
        <circle cx="50" cy="50" r="56" stroke-width="4" [class]="styles.halo" />
      </g>
      @if (name() === 'config') {
        <ellipse
          cx="50"
          cy="52"
          rx="83"
          ry="15"
          transform="rotate(-14 50 52)"
          stroke-width="4"
          [class]="styles.ringBehind"
        />
      }
    </svg>
    <app-ball>
      @switch (name()) {
        @case ('multiplayer') {
          @for (y of stripes; track y) {
            <svg:rect
              x="-20"
              [attr.y]="y"
              width="140"
              height="8"
              transform="rotate(-15 50 50)"
              [class]="styles.mark"
            />
          }
        }
        @case ('singleplayer') {
          <svg:circle cx="68" cy="65" r="13" [class]="styles.mark" />
          <svg:circle cx="38" cy="74" r="7.5" [class]="styles.mark" />
          <svg:circle cx="75" cy="33" r="6.5" [class]="styles.mark" />
          <svg:circle cx="27" cy="47" r="4.5" [class]="styles.mark" />
        }
      }
    </app-ball>
    @if (name() === 'config') {
      <svg viewBox="0 0 100 100" [class]="styles.around">
        <path
          d="M-33 52a83 15 0 0 0 166 0"
          transform="rotate(-14 50 52)"
          stroke-width="4"
          [class]="styles.ringInFront"
        />
      </svg>
    }
    @if (name() === 'singleplayer') {
      <div [class]="styles.moon">
        <svg viewBox="0 0 100 100" [class]="styles.around">
          <circle cx="50" cy="-14" r="6" [class]="styles.star" />
        </svg>
      </div>
    }
  `,
})
export class Planet {
  readonly name = input.required<PlanetName>();
  readonly picked = input(false);

  private readonly colors: Readonly<Record<PlanetName, string>> = {
    multiplayer: css({ color: 'mode.multiplayer' }),
    singleplayer: css({ color: 'mode.singleplayer' }),
    config: css({ color: 'mode.config' }),
  };
  protected readonly stripes = STRIPES;
  protected readonly styles = {
    root: css({ display: 'block', pos: 'absolute', inset: '0' }),
    around: css({ pos: 'absolute', inset: '0', w: 'full', h: 'full', overflow: 'visible' }),
    shown: css({ transitionProperty: 'opacity', transitionDuration: 'pick' }),
    hidden: css({
      opacity: 'hidden',
      transitionProperty: 'opacity',
      transitionDuration: 'pick',
    }),
    glow: css({ fill: 'currentColor', opacity: 'glow' }),
    halo: css({ fill: 'bg.canvas', stroke: 'currentColor' }),
    mark: css({ fill: 'sky.mark' }),
    star: css({ fill: 'sky.star' }),
    ringBehind: css({ fill: 'none', stroke: 'sky.line' }),
    ringInFront: css({ fill: 'none', stroke: 'sky.star' }),
    moon: css({ pos: 'absolute', inset: '0', animation: 'moon' }),
  };
  protected readonly root = computed(() => cx(this.styles.root, this.colors[this.name()]));
}
