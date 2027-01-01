import { ChangeDetectionStrategy, Component } from '@angular/core';
import { css } from 'styled-system/css';
import type { SkyBody } from '../../../../core/galaxy/galaxy';
import { HomeGalaxy } from '../../../../ui/home-galaxy/home-galaxy';
import { Planet } from '../../../../features/planet/planet';

const WIDTH = 760;
const HEIGHT = 500;
const BAR = 54;
const STROKE = 5;
const CORNER = 28;
const EDGE = STROKE / 2;
const across = (units: number): string => `${(100 * units) / WIDTH}%`;
const down = (units: number): string => `${(100 * units) / HEIGHT}%`;

type Place = Readonly<Record<'left' | 'top' | 'width' | 'height', string>>;

function placed(x: number, y: number, size: number): Place {
  return {
    left: across(x),
    top: down(y),
    width: across(size),
    height: down(size),
  };
}

const PLANETS: readonly { name: SkyBody; place: Place }[] = [
  { name: 'ranked', place: placed(76, 136, 105) },
  { name: 'config', place: placed(66, 330, 84) },
  { name: 'sprint', place: placed(478, 296, 84) },
  { name: 'survival', place: placed(590, 394, 50) },
];

@Component({
  selector: 'app-menu-window',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [HomeGalaxy, Planet],
  host: {
    role: 'img',
    'aria-label': 'The Start menu of blubb.io in its own window',
    '[class]': 'styles.root',
    '[style.aspect-ratio]': 'shape',
  },
  template: `
    <svg [attr.viewBox]="box" [class]="styles.layer">
      <rect x="14" y="14" width="100%" height="100%" [attr.rx]="corner" [class]="styles.shadow" />
      <rect
        width="100%"
        height="100%"
        [attr.rx]="corner"
        [attr.stroke-width]="stroke"
        [class]="styles.frame"
      />
      <path [attr.d]="barEnd" [attr.stroke-width]="stroke" [class]="styles.frame" />
      <circle cx="34" cy="29" r="8" [class]="styles.close" />
      <circle cx="60" cy="29" r="8" [class]="styles.minimize" />
      <circle cx="86" cy="29" r="8" [class]="styles.maximize" />
      <text x="380" y="36" text-anchor="middle" font-size="18" [class]="styles.name">blubb.io</text>
    </svg>
    <div [class]="styles.inside" [style.clip-path]="insideTheFrame">
      <div [class]="styles.home" [style]="home">
        <app-home-galaxy />
      </div>
    </div>
    @for (planet of planets; track planet.name) {
      <div [class]="styles.planet" [style]="planet.place">
        <app-planet [name]="planet.name" />
      </div>
    }
    <svg [attr.viewBox]="box" [class]="styles.layer">
      <g transform="rotate(3 620 160)">
        <rect x="521" y="99" width="206" height="136" rx="22" [class]="styles.pink" />
        <rect x="512" y="90" width="206" height="136" rx="22" [class]="styles.paper" />
        <text x="532" y="130" font-size="30" [class]="styles.logo">Multiplayer</text>
        <g fill-opacity="0.25" [class]="styles.lines">
          <rect x="532" y="146" width="150" height="8" rx="4" />
          <rect x="532" y="162" width="110" height="8" rx="4" />
        </g>
        <rect x="532" y="182" width="86" height="28" rx="14" [class]="styles.pink" />
      </g>
    </svg>
  `,
})
export class MenuWindow {
  protected readonly box = `0 0 ${WIDTH} ${HEIGHT}`;
  protected readonly corner = CORNER;
  protected readonly stroke = STROKE;
  protected readonly barEnd = `M0 ${BAR}H${WIDTH}`;
  protected readonly insideTheFrame = `inset(${down(BAR + EDGE)} ${across(EDGE)} ${down(EDGE)} round 0 0 ${across(CORNER - EDGE)} ${across(CORNER - EDGE)} / 0 0 ${down(CORNER - EDGE)} ${down(CORNER - EDGE)})`;
  protected readonly shape = `${WIDTH} / ${HEIGHT}`;
  protected readonly planets = PLANETS;
  protected readonly home = placed(252, 206, 160);

  protected readonly styles = {
    root: css({ display: 'block', pos: 'relative', w: 'full' }),
    layer: css({ pos: 'absolute', inset: '0', w: 'full', h: 'full', overflow: 'visible' }),
    shadow: css({ fill: 'moon.desktopApp' }),
    frame: css({ fill: 'bg.canvas', stroke: 'sky.star' }),
    close: css({ fill: 'mode.multiplayer' }),
    minimize: css({ fill: 'mode.config' }),
    maximize: css({ fill: 'mode.singleplayer' }),
    name: css({ textStyle: 'galaxy.logo', fill: 'sky.star' }),
    inside: css({
      pos: 'absolute',
      inset: '0',
    }),
    home: css({ pos: 'absolute' }),
    planet: css({ pos: 'absolute' }),
    logo: css({ textStyle: 'galaxy.logo', fill: 'sky.ink' }),
    pink: css({ fill: 'mode.multiplayer' }),
    paper: css({ fill: 'sky.star' }),
    lines: css({ fill: 'sky.ink' }),
  };
}
