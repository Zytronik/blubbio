import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import type { RankId } from '@blubbio/shared';
import { css, cx } from 'styled-system/css';
import type { SkyBody } from '../../core/galaxy/galaxy';
import { PLANET_COLORS } from '../../core/galaxy/galaxy-page';
import { SMALL_ROOMS } from '../../core/galaxy/sky-map';
import { rankPlanet } from '../../core/ranked/rank-planets';
import { Ball } from '../../ui/ball/ball';

interface RoomMoon {
  planet: string;
  place: Readonly<Record<'left' | 'top' | 'width', string>>;
}

const LINES = [-20, -6, 8, 22, 36, 50, 64, 78, 92, 106];
const CORONA = [
  'M40.7 -14.3Q50 -9 59.3 -14.3Q68.6 -19.5 74.1 -10.3Q79.5 -1.1 90.2 -1Q100.9 -0.9 101 9.8Q101.1 20.5 110.3 25.9Q119.5 31.4 114.3 40.7Q109 50 114.3 59.3Q119.5 68.6 110.3 74.1Q101.1 79.5 101 90.2Q100.9 100.9 90.2 101Q79.5 101.1 74.1 110.3Q68.6 119.5 59.3 114.3Q50 109 40.7 114.3Q31.4 119.5 25.9 110.3Q20.5 101.1 9.8 101Q-0.9 100.9 -1 90.2Q-1.1 79.5 -10.3 74.1Q-19.5 68.6 -14.3 59.3Q-9 50 -14.3 40.7Q-19.5 31.4 -10.3 25.9Q-1.1 20.5 -1 9.8Q-0.9 -0.9 9.8 -1Q20.5 -1.1 25.9 -10.3Q31.4 -19.5 40.7 -14.3z',
  'M41.7 -6.9Q50 -2 58.3 -6.9Q66.6 -11.8 71.3 -3.4Q76 5 85.6 4.9Q95.3 4.7 95.1 14.4Q95 24 103.4 28.7Q111.8 33.4 106.9 41.7Q102 50 106.9 58.3Q111.8 66.6 103.4 71.3Q95 76 95.1 85.6Q95.3 95.3 85.6 95.1Q76 95 71.3 103.4Q66.6 111.8 58.3 106.9Q50 102 41.7 106.9Q33.4 111.8 28.7 103.4Q24 95 14.4 95.1Q4.7 95.3 4.9 85.6Q5 76 -3.4 71.3Q-11.8 66.6 -6.9 58.3Q-2 50 -6.9 41.7Q-11.8 33.4 -3.4 28.7Q5 24 4.9 14.4Q4.7 4.7 14.4 4.9Q24 5 28.7 -3.4Q33.4 -11.8 41.7 -6.9z',
];
const PLAYS = 13;
const WATCHES = 7;
const room = css({
  pos: 'absolute',
  inset: '0',
  transitionProperty: 'transform',
  transitionDuration: 'pick',
  transitionTimingFunction: 'var(--swell, {easings.spring})',
});
const orbit = css.raw({ pos: 'absolute', inset: '0', animationStyle: 'turn' });
const moon = css.raw({ pos: 'absolute', aspectRatio: 'round', animationStyle: 'turn' });
const backwards = css.raw({ animationDirection: 'reverse' });
const roomMoon = (x: number, y: number, radius: number, rank: RankId): RoomMoon => ({
  planet: rankPlanet(rank),
  place: { left: `${x - 2 * radius}%`, top: `${y - 2 * radius}%`, width: `${4 * radius}%` },
});
const ROOMS = [
  {
    name: 'ranked',
    backwards: false,
    moons: [
      roomMoon(50, -20, PLAYS, 'b_plus'),
      roomMoon(110.6, 85, PLAYS, 'p_plus'),
      roomMoon(-10.6, 85, WATCHES, 'e_minus'),
    ],
  },
  {
    name: 'sprint',
    backwards: true,
    moons: [roomMoon(99.5, 0.5, PLAYS, 'a_plus')],
  },
  {
    name: 'survival',
    backwards: false,
    moons: [
      roomMoon(0.5, 0.5, PLAYS, 'w_plus'),
      roomMoon(99.5, 99.5, PLAYS, 'e_minus'),
      roomMoon(0.5, 99.5, WATCHES, 'b_plus'),
    ],
  },
  {
    name: 'highscore',
    backwards: true,
    moons: [roomMoon(-20, 50, PLAYS, 'p_plus')],
  },
] as const;

const swing = css.raw({
  transitionProperty: 'rotate',
  transitionDuration: 'flight',
  transitionTimingFunction: 'var(--swell, {easings.glide})',
});
const STRIPES = [-6, 12, 30, 48, 66, 84, 102];

const light = css.raw({
  pos: 'absolute',
  inset: '0',
  rounded: 'full',
  layerStyle: 'holeLight',
  opacity: 'glow',
  transitionProperty: 'opacity',
  transitionDuration: 'pick',
});

@Component({
  selector: 'app-planet',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Ball],
  host: { '[class]': 'root()', 'aria-hidden': 'true' },
  template: `
    @if (name() === 'survival') {
      <div [class]="closeUp() ? styles.halfLight : styles.dark"></div>
    }
    <svg viewBox="0 0 100 100" [class]="styles.around">
      @if (name() === 'highscore') {
        @for (wave of corona; track wave) {
          <path [attr.d]="wave" [class]="styles.corona" />
        }
      }
      @if (name() !== 'rooms') {
        <g [class]="picked() ? styles.shown : styles.hidden">
          <circle cx="50" cy="50" r="64" [class]="styles.glow" />
          <circle cx="50" cy="50" r="56" stroke-width="4" [class]="styles.halo" />
        </g>
      }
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
      @if (name() === 'survival') {
        <g [class]="closeUp() ? styles.hidden : styles.shown">
          <g transform="rotate(-12 50 50)" stroke-width="2.5" [class]="styles.pull">
            <ellipse cx="50" cy="50" rx="94" ry="43" [class]="styles.farPull" />
            <ellipse cx="50" cy="50" rx="75" ry="34" />
          </g>
          <circle cx="-24" cy="84" r="7" stroke-width="2.5" [class]="styles.bubble" />
          <circle cx="128" cy="80" r="9" stroke-width="2.5" [class]="styles.bubble" />
          <circle cx="112" cy="14" r="4.5" stroke-width="2.5" [class]="styles.bubble" />
        </g>
        <g [class]="closeUp() ? styles.shown : styles.hidden">
          <circle cx="50" cy="50" r="57" [class]="styles.glow" />
        </g>
        <circle cx="50" cy="50" r="47.5" stroke-width="5" [class]="styles.hole" />
      }
    </svg>
    @if (name() === 'rooms') {
      @for (room of rooms; track room.name) {
        <div [class]="styles.room" [style.transform]="placed(room.name)">
          <app-planet [name]="room.name" [closeUp]="true" />
          <div [class]="picked() ? styles.swung : styles.swing">
            <div [class]="room.backwards ? styles.turningBack : styles.turning">
              <svg viewBox="0 0 100 100" [class]="styles.around">
                <circle
                  cx="50"
                  cy="50"
                  r="70"
                  stroke-width="2.5"
                  stroke-dasharray="7 7"
                  [class]="styles.orbit"
                />
              </svg>
              @for (moon of room.moons; track moon) {
                <img
                  [src]="moon.planet"
                  alt=""
                  [style]="moon.place"
                  [class]="
                    (picked() ? styles.moonsPicked : styles.moons)[
                      room.backwards ? 'forwards' : 'backwards'
                    ]
                  "
                />
              }
            </div>
          </div>
        </div>
      }
    } @else if (name() !== 'survival') {
      <app-ball [underText]="underText()">
        @switch (name()) {
          @case ('ranked') {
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
          @case ('sprint') {
            @for (x of lines; track x) {
              <svg:rect
                [attr.x]="x"
                y="-20"
                width="5"
                height="140"
                transform="rotate(30 50 50)"
                [class]="styles.mark"
              />
            }
          }
        }
      </app-ball>
    }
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
  `,
})
export class Planet {
  readonly name = input.required<SkyBody>();
  readonly picked = input(false);
  readonly closeUp = input(false);
  readonly underText = input(false);

  protected readonly lines = LINES;
  protected readonly corona = CORONA;
  protected readonly stripes = STRIPES;
  protected readonly rooms = ROOMS;
  protected readonly styles = {
    root: css({ display: 'block', pos: 'absolute', inset: '0', color: '[var(--planet)]' }),
    around: css({ pos: 'absolute', inset: '0', w: 'full', h: 'full', overflow: 'visible' }),
    shown: css({ transitionProperty: 'opacity', transitionDuration: 'pick' }),
    hidden: css({
      opacity: 'hidden',
      transitionProperty: 'opacity',
      transitionDuration: 'pick',
    }),
    halfLight: css(light),
    dark: css(light, { opacity: 'hidden' }),
    glow: css({ fill: 'currentColor', opacity: 'glow' }),
    halo: css({ fill: 'bg.canvas', stroke: 'currentColor' }),
    mark: css({ fill: 'sky.mark' }),
    corona: css({ fill: 'currentColor', opacity: 'inactive' }),
    orbit: css({ fill: 'none', stroke: 'sky.name' }),
    room,
    swing: css(swing, { pos: 'absolute', inset: '0' }),
    swung: css(swing, { pos: 'absolute', inset: '0', rotate: '220deg' }),
    turning: css(orbit),
    turningBack: css(orbit, backwards),
    moons: { forwards: css(moon, swing), backwards: css(moon, swing, backwards) },
    moonsPicked: {
      forwards: css(moon, swing, { rotate: '-220deg' }),
      backwards: css(moon, swing, backwards, { rotate: '-220deg' }),
    },
    pull: css({ fill: 'none', stroke: 'currentColor', opacity: 'inactive' }),
    farPull: css({ opacity: 'inactive' }),
    hole: css({ fill: 'sky.hole', stroke: 'currentColor' }),
    bubble: css({ fill: 'none', stroke: 'sky.name' }),
    ringBehind: css({ fill: 'none', stroke: 'sky.line' }),
    ringInFront: css({ fill: 'none', stroke: 'sky.star' }),
  };
  protected readonly root = computed(() => cx(this.styles.root, PLANET_COLORS[this.name()]));

  protected placed(name: keyof typeof SMALL_ROOMS): string {
    const { x, y, size } = SMALL_ROOMS[name][this.picked() ? 'picked' : 'resting'];
    return `translate(${x}%, ${y}%) scale(${size / 100})`;
  }
}
