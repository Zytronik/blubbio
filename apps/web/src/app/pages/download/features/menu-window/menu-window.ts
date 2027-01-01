import { ChangeDetectionStrategy, Component } from '@angular/core';
import { css } from 'styled-system/css';
import type { SkyBody } from '../../../../core/galaxy/galaxy';
import { Planet } from '../../../../features/planet/planet';
import { Ball } from '../../../../ui/ball/ball';

const WIDTH = 760;
const HEIGHT = 500;

type Place = Readonly<Record<'left' | 'top' | 'width' | 'height', string>>;

function placed(x: number, y: number, size: number): Place {
  return {
    left: `${(100 * x) / WIDTH}%`,
    top: `${(100 * y) / HEIGHT}%`,
    width: `${(100 * size) / WIDTH}%`,
    height: `${(100 * size) / HEIGHT}%`,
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
  imports: [Ball, Planet],
  host: {
    role: 'img',
    'aria-label': 'The Start menu of blubb.io in its own window',
    '[class]': 'styles.root',
    '[style.aspect-ratio]': 'shape',
  },
  template: `
    <svg [attr.viewBox]="box" [class]="styles.layer">
      <rect x="14" y="14" width="100%" height="100%" rx="28" [class]="styles.shadow" />
      <rect width="100%" height="100%" rx="28" stroke-width="5" [class]="styles.frame" />
      <path d="M3 54H757" stroke-width="5" [class]="styles.frame" />
      <circle cx="34" cy="29" r="8" [class]="styles.close" />
      <circle cx="60" cy="29" r="8" [class]="styles.minimize" />
      <circle cx="86" cy="29" r="8" [class]="styles.maximize" />
      <text x="380" y="36" text-anchor="middle" font-size="18" [class]="styles.name">blubb.io</text>
      <g stroke-width="2" stroke-dasharray="6 6" [class]="styles.orbits">
        <ellipse cx="330" cy="290" rx="240" ry="130" transform="rotate(-8 330 290)" />
        <path d="M40 440Q330 540 720 330" />
      </g>
    </svg>
    <div [class]="styles.home" [style]="home">
      <app-ball>
        <svg:text x="46" y="62" text-anchor="middle" font-size="31" [class]="styles.logo">
          blubb
        </svg:text>
      </app-ball>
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
    orbits: css({ fill: 'none', stroke: 'sky.line' }),
    home: css({ pos: 'absolute', color: 'sky.star' }),
    planet: css({ pos: 'absolute' }),
    logo: css({ textStyle: 'galaxy.logo', fill: 'sky.ink' }),
    pink: css({ fill: 'mode.multiplayer' }),
    paper: css({ fill: 'sky.star' }),
    lines: css({ fill: 'sky.ink' }),
  };
}
