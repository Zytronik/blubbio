import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { css } from 'styled-system/css';
import { Galaxy, PLANET_NAMES } from '../../core/galaxy/galaxy';
import {
  CONSTELLATIONS,
  HOME,
  HOME_SIZE,
  ORBITS,
  PLANETS,
  PLANET_SIZE,
  placeOf,
} from '../../core/galaxy/sky-map';
import { Ball } from '../../ui/ball/ball';
import { Planet } from '../planet/planet';

const flight = css.raw({
  transitionProperty: 'transform, opacity',
  transitionDuration: 'flight',
  transitionTimingFunction: 'flight',
});
const layer = css.raw(flight, { pos: 'absolute', inset: '0', w: 'full', h: 'full' });
const horizon = css.raw(flight, {
  pos: 'absolute',
  stageX: { base: -785, _wide: -260 },
  stageY: { base: 640, _wide: 560 },
  stageW: 1960,
  stageH: 1960,
  rounded: 'full',
  bg: 'sky.horizon',
  animationStyle: 'ascend',
});
const farStars = css.raw(flight, { layerStyle: 'farStars', pos: 'absolute', inset: '0' });
const nearStars = css.raw(flight, { layerStyle: 'nearStars', pos: 'absolute', inset: '0' });
const placed = css.raw(flight, {
  pos: 'absolute',
  start: '0',
  insetBlockStart: '0',
  transform: { base: 'var(--narrow)', _wide: 'var(--wide)' },
});
const floating = css.raw({ pos: 'relative', w: 'full', h: 'full', animationStyle: 'planet' });
const pick = css.raw({
  w: 'full',
  h: 'full',
  transitionProperty: 'transform',
  transitionDuration: 'pick',
  transitionTimingFunction: 'spring',
});

@Component({
  selector: 'app-galaxy-sky',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Ball, Planet],
  template: `
    @if (galaxy.view(); as view) {
      <div data-galaxy aria-hidden="true" [class]="styles.root" [animate.leave]="styles.leaving">
        <div [class]="styles.farStars[view]"></div>
        <div [class]="styles.nearStars[view]"><div [class]="styles.sparks"></div></div>
        <div [class]="styles.stage">
          <div [class]="styles.horizon[view]"></div>
          <div [class]="styles.whileWelcome[view]">
            <svg viewBox="0 0 1440 900" [class]="styles.wide">
              <ellipse
                cx="720"
                cy="1400"
                rx="1150"
                ry="550"
                stroke-width="2"
                [class]="styles.orbit"
              />
              @for (bubble of bubbles; track bubble.x) {
                <circle
                  [attr.cx]="bubble.x"
                  [attr.cy]="bubble.y"
                  [attr.r]="bubble.r"
                  stroke-width="3"
                  [class]="styles.bubble"
                />
              }
            </svg>
          </div>
          <div [class]="styles.whileStart[view]">
            @for (system of orbits; track system.shape) {
              <svg [attr.viewBox]="system.viewBox" [class]="styles[system.shape]">
                <g [attr.transform]="'rotate(-10 ' + system.x + ' ' + system.y + ')'">
                  @for (radius of system.radii; track radius) {
                    <ellipse
                      [attr.cx]="system.x"
                      [attr.cy]="system.y"
                      [attr.rx]="radius[0]"
                      [attr.ry]="radius[1]"
                      stroke-width="2"
                      [class]="$first ? styles.orbit : styles.farOrbit"
                    />
                  }
                </g>
              </svg>
            }
          </div>
          @for (group of constellations; track group.name) {
            <div [class]="group.view === view ? styles.shown : styles.hidden">
              <svg viewBox="0 0 1440 900" [class]="styles.wide">
                <g [attr.transform]="'translate(' + group.x + ' ' + group.y + ')'">
                  <polyline [attr.points]="group.line" [class]="styles.line" />
                  @for (star of group.stars; track star) {
                    <circle
                      [attr.cx]="star[0]"
                      [attr.cy]="star[1]"
                      r="2.5"
                      [class]="styles.spark"
                    />
                  }
                  <text y="82" [class]="styles.name">{{ group.name }}</text>
                </g>
              </svg>
            </div>
          }
          <div [class]="styles.home" [style]="homeAt[view]">
            <div [class]="styles.homeBall">
              <app-ball />
              <svg
                viewBox="0 0 100 100"
                text-anchor="middle"
                [class]="view === 'welcome' ? styles.shown : styles.hidden"
              >
                <text x="50" y="62" font-size="42" [class]="styles.logo">.io</text>
              </svg>
              <svg
                viewBox="0 0 260 260"
                text-anchor="middle"
                [class]="view === 'start' ? styles.shown : styles.hidden"
              >
                <text x="130" y="140" font-size="66" [class]="styles.logo">blubb</text>
                <text x="130" y="168" font-size="16" [class]="styles.logo">.io</text>
              </svg>
            </div>
          </div>
          @for (planet of planets; track planet) {
            @let picked = view === 'start' && galaxy.picked() === planet;
            <div [class]="styles.planet" [style]="planetAt[planet][view]">
              <div [class]="picked ? styles.picked : styles.resting">
                <div [class]="styles.floating[planet]">
                  <app-planet [name]="planet" [picked]="picked" />
                </div>
              </div>
            </div>
          }
        </div>
      </div>
    }
  `,
})
export class GalaxySky {
  protected readonly galaxy = inject(Galaxy);
  protected readonly planets = PLANET_NAMES;
  protected readonly constellations = CONSTELLATIONS;
  protected readonly orbits = ORBITS;
  protected readonly bubbles = [
    { x: 323, y: 403, r: 22 },
    { x: 735, y: 345, r: 14 },
    { x: 251, y: 261, r: 10 },
  ];
  protected readonly homeAt = placeOf(HOME, HOME_SIZE);
  protected readonly planetAt = {
    multiplayer: placeOf(PLANETS.multiplayer, PLANET_SIZE),
    singleplayer: placeOf(PLANETS.singleplayer, PLANET_SIZE),
    config: placeOf(PLANETS.config, PLANET_SIZE),
  };

  protected readonly styles = {
    root: css({
      pos: 'absolute',
      inset: '0',
      zIndex: 'behind',
      overflow: 'hidden',
      pointerEvents: 'none',
      display: 'flex',
      justifyContent: 'center',
      alignItems: { base: 'flex-start', _wide: 'center' },
      bg: 'bg.canvas',
    }),
    leaving: css({ animation: 'fadeOut' }),
    farStars: {
      welcome: css(farStars, { transform: 'scale(1.1)' }),
      start: css(farStars, { transform: 'translate(-2%, -3%) scale(1.16)' }),
    },
    nearStars: {
      welcome: css(nearStars, { transform: 'scale(1.2)' }),
      start: css(nearStars, { transform: 'translate(-6%, -9%) scale(1.45)' }),
    },
    sparks: css({ layerStyle: 'sparks', w: 'full', h: 'full', animation: 'twinkle' }),
    stage: css({
      pos: 'relative',
      flexShrink: '0',
      stageW: { base: 390, _wide: 1440 },
      stageH: { base: 844, _wide: 900 },
    }),
    horizon: {
      welcome: css(horizon),
      start: css(horizon, { transform: 'translateY(25%)' }),
    },
    whileWelcome: {
      welcome: css(layer),
      start: css(layer, { opacity: 'hidden', transform: 'translateY(30%) scale(1.4)' }),
    },
    whileStart: {
      welcome: css(layer, { opacity: 'hidden', transform: 'scale(0.4)' }),
      start: css(layer),
    },
    shown: css(layer),
    hidden: css(layer, { opacity: 'hidden' }),
    wide: css({
      display: { base: 'none', _wide: 'block' },
      w: 'full',
      h: 'full',
      overflow: 'visible',
    }),
    narrow: css({
      display: { base: 'block', _wide: 'none' },
      w: 'full',
      h: 'full',
      overflow: 'visible',
    }),
    orbit: css({ fill: 'none', stroke: 'sky.line', strokeDasharray: '6 6' }),
    farOrbit: css({ fill: 'none', stroke: 'sky.faint', strokeDasharray: '6 6' }),
    bubble: css({ fill: 'sky.faint', stroke: 'sky.line' }),
    line: css({ fill: 'none', stroke: 'sky.line' }),
    spark: css({ fill: 'sky.spark' }),
    name: css({ fill: 'sky.name', textStyle: 'galaxy.star' }),
    logo: css({ fill: 'sky.ink', textStyle: 'galaxy.logo' }),
    home: css(placed, { stageW: 260, stageH: 260, color: 'sky.star' }),
    planet: css(placed, { stageW: 200, stageH: 200 }),
    resting: css(pick),
    picked: css(pick, { transform: 'scale(1.4)' }),
    homeBall: css({ pos: 'relative', w: 'full', h: 'full', animationStyle: 'pop', after: 160 }),
    floating: {
      singleplayer: css(floating, {
        after: 220,
        '--float-time': '8.5s',
        '--float-to': '14px 9px',
        '--float-tilt': '-9deg',
      }),
      multiplayer: css(floating, {
        after: 280,
        '--float-time': '6.5s',
        '--float-to': '0 -18px',
        '--float-tilt': '6deg',
      }),
      config: css(floating, {
        after: 340,
        '--float-time': '11s',
        '--float-to': '-16px -6px',
        '--float-tilt': '10deg',
      }),
    },
  };
}
