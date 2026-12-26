import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { SOLO_MODES, type SoloMode } from '@blubbio/shared';
import { css, cx } from 'styled-system/css';
import { Galaxy, type LonePlanet } from '../../core/galaxy/galaxy';
import { PLANET_COLORS } from '../../core/galaxy/galaxy-page';
import {
  CLOSE_UPS,
  CONSTELLATIONS,
  FLUNG_BUBBLES,
  HOME,
  HOME_SIZE,
  MODES,
  ORBITS,
  PASSED_BUBBLES,
  PLANETS,
  PLANET_SIZE,
  PULLED_BUBBLES,
  PULL_RINGS,
  placeOf,
  sceneOf,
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
const sceneAround = css.raw(placed, { stageW: 1440, stageH: 900 });
const planet = css.raw(placed, { stageW: 200, stageH: 200, animationStyle: 'drift' });
const MULTIPLAYER = css.raw({
  '--float-time': '6.5s',
  '--float-to': '0 -11px',
  '--float-tilt': '6deg',
});
const CONFIG = css.raw({
  '--float-time': '11s',
  '--float-to': '-10px -4px',
  '--float-tilt': '10deg',
});
const SPRINT = css.raw({
  '--float-time': '7.5s',
  '--float-to': '5px -6px',
  '--float-tilt': '8deg',
});
const HIGHSCORE = css.raw({
  '--float-time': '10s',
  '--float-to': '-6px 4px',
  '--float-tilt': '-7deg',
});
const SURVIVAL = css.raw({
  '--float-time': '6s',
  '--float-to': '4px 7px',
  '--float-tilt': '10deg',
});
const floating = css.raw({ pos: 'relative', w: 'full', h: 'full', animationStyle: 'planet' });
const pick = css.raw({
  w: 'full',
  h: 'full',
  transitionProperty: 'transform',
  transitionDuration: 'pick',
  transitionTimingFunction: 'spring',
});

interface Scene {
  at: ReturnType<typeof sceneOf>;
  planet: (typeof CLOSE_UPS)[SoloMode];
  tilt: string;
}

function around(mode: SoloMode, degrees: number): Scene {
  const spot = CLOSE_UPS[mode];
  return { at: sceneOf(mode), planet: spot, tilt: `rotate(${degrees} ${spot.x} ${spot.y})` };
}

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
          <div [class]="styles.whileSolo[view]">
            <svg viewBox="0 0 1440 900" [class]="styles.wide">
              <ellipse
                cx="400"
                cy="520"
                rx="750"
                ry="260"
                transform="rotate(-18 400 520)"
                stroke-width="2"
                [class]="styles.orbit"
              />
            </svg>
          </div>
          @for (scene of orbitScenes; track scene) {
            <div [class]="styles.sceneAround" [style]="scene.at[view]">
              <svg viewBox="0 0 1440 900" [class]="styles.scene">
                <ellipse
                  [attr.cx]="scene.planet.x"
                  [attr.cy]="scene.planet.y"
                  [attr.rx]="scene.rx"
                  [attr.ry]="scene.ry"
                  [attr.transform]="scene.tilt"
                  stroke-width="2"
                  [class]="styles.orbit"
                />
              </svg>
              @for (bubble of scene.bubbles; track bubble) {
                <div [class]="styles.driftingBubble" [style]="bubble"></div>
              }
            </div>
          }
          <div [class]="styles.pull" [style]="blackHole.at[view]">
            <svg viewBox="0 0 1440 900" [class]="styles.scene">
              @for (ring of rings; track ring) {
                <ellipse
                  [attr.cx]="blackHole.planet.x"
                  [attr.cy]="blackHole.planet.y"
                  [attr.rx]="ring.rx"
                  [attr.ry]="ring.ry"
                  [attr.stroke-opacity]="ring.strength"
                  [attr.transform]="blackHole.tilt"
                  stroke-width="3"
                  [class]="styles.pullRing"
                />
              }
            </svg>
            @for (bubble of pulledBubbles; track bubble) {
              <div [class]="styles.driftingBubble" [style]="bubble"></div>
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
                  <text
                    [attr.x]="group.middle"
                    [attr.y]="group.bottom + 20"
                    text-anchor="middle"
                    [class]="styles.name"
                  >
                    {{ group.name }}
                  </text>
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
                [class]="view === 'welcome' ? styles.hidden : styles.shown"
              >
                <text x="130" y="140" font-size="66" [class]="styles.logo">blubb</text>
                <text x="130" y="168" font-size="16" [class]="styles.logo">.io</text>
              </svg>
            </div>
          </div>
          @for (planet of planets; track planet) {
            @let picked = view === 'start' && galaxy.picked() === planet;
            <div [class]="styles.planets[planet]" [style]="planetAt[planet][view]">
              <div [class]="picked ? styles.picked : styles.resting">
                <div [class]="styles.floating[planet]">
                  <app-planet [name]="planet" [picked]="picked" />
                </div>
              </div>
            </div>
          }
          @for (mode of modes; track mode) {
            @let picked =
              view === 'solo'
                ? galaxy.pickedMode() === mode
                : view === 'start' && galaxy.picked() === 'singleplayer';
            <div [class]="styles.modes[mode]" [style]="modeAt[mode][view]">
              <div [class]="picked ? styles.pickedMode : styles.resting">
                <div [class]="view === 'survival' && mode === view ? styles.pulsing : styles.still">
                  <div [class]="styles.floating[mode]">
                    <app-planet [name]="mode" [picked]="picked" [closeUp]="view === mode" />
                  </div>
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
  protected readonly planets: readonly LonePlanet[] = ['multiplayer', 'config'];
  protected readonly modes = SOLO_MODES;
  protected readonly constellations = CONSTELLATIONS.map((group) => {
    const across = group.stars.map(([x]) => x);
    return {
      ...group,
      middle: (Math.min(...across) + Math.max(...across)) / 2,
      bottom: Math.max(...group.stars.map(([, y]) => y)),
    };
  });
  protected readonly orbits = ORBITS;
  protected readonly bubbles = [
    { x: 323, y: 403, r: 22 },
    { x: 735, y: 345, r: 14 },
    { x: 251, y: 261, r: 10 },
  ];
  protected readonly orbitScenes = [
    { ...around('sprint', -8), rx: 450, ry: 150, bubbles: PASSED_BUBBLES },
    { ...around('highscore', -14), rx: 290, ry: 90, bubbles: FLUNG_BUBBLES },
  ];
  protected readonly blackHole = around('survival', -12);
  protected readonly rings = PULL_RINGS;
  protected readonly pulledBubbles = PULLED_BUBBLES;
  protected readonly homeAt = placeOf(HOME, HOME_SIZE);
  protected readonly planetAt = {
    multiplayer: placeOf(PLANETS.multiplayer, PLANET_SIZE),
    config: placeOf(PLANETS.config, PLANET_SIZE),
  };
  protected readonly modeAt = {
    sprint: placeOf(MODES.sprint, PLANET_SIZE),
    highscore: placeOf(MODES.highscore, PLANET_SIZE),
    survival: placeOf(MODES.survival, PLANET_SIZE),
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
      solo: css(farStars, { transform: 'translate(-4%, -6%) scale(1.4)' }),
      sprint: css(farStars, { transform: 'translate(-2%, -10%) scale(1.7)' }),
      highscore: css(farStars, { transform: 'translate(2%, -4%) scale(1.7)' }),
      survival: css(farStars, { transform: 'translate(4%, -8%) scale(1.7)' }),
    },
    nearStars: {
      welcome: css(nearStars, { transform: 'scale(1.2)' }),
      start: css(nearStars, { transform: 'translate(-6%, -9%) scale(1.45)' }),
      solo: css(nearStars, { transform: 'translate(-10%, -20%) scale(2.2)' }),
      sprint: css(nearStars, { transform: 'translate(-6%, -30%) scale(3)' }),
      highscore: css(nearStars, { transform: 'translate(6%, -12%) scale(3)' }),
      survival: css(nearStars, { transform: 'translate(10%, -25%) scale(3)' }),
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
      solo: css(horizon, { transform: 'translateY(60%)' }),
      sprint: css(horizon, { transform: 'translateY(100%)' }),
      highscore: css(horizon, { transform: 'translateY(100%)' }),
      survival: css(horizon, { transform: 'translateY(100%)' }),
    },
    whileWelcome: {
      welcome: css(layer),
      start: css(layer, { opacity: 'hidden', transform: 'translateY(30%) scale(1.4)' }),
      solo: css(layer, { opacity: 'hidden', transform: 'translateY(30%) scale(1.4)' }),
      sprint: css(layer, { opacity: 'hidden', transform: 'translateY(30%) scale(1.4)' }),
      highscore: css(layer, { opacity: 'hidden', transform: 'translateY(30%) scale(1.4)' }),
      survival: css(layer, { opacity: 'hidden', transform: 'translateY(30%) scale(1.4)' }),
    },
    whileStart: {
      welcome: css(layer, { opacity: 'hidden', transform: 'scale(0.4)' }),
      start: css(layer),
      solo: css(layer, { opacity: 'hidden', transform: 'scale(4)', transformOrigin: '57% 58%' }),
      sprint: css(layer, { opacity: 'hidden', transform: 'scale(4)', transformOrigin: '57% 58%' }),
      highscore: css(layer, {
        opacity: 'hidden',
        transform: 'scale(4)',
        transformOrigin: '57% 58%',
      }),
      survival: css(layer, {
        opacity: 'hidden',
        transform: 'scale(4)',
        transformOrigin: '57% 58%',
      }),
    },
    whileSolo: {
      welcome: css(layer, {
        opacity: 'hidden',
        transform: 'scale(0.2)',
        transformOrigin: '57% 58%',
      }),
      start: css(layer, { opacity: 'hidden', transform: 'scale(0.2)', transformOrigin: '57% 58%' }),
      solo: css(layer, { transformOrigin: '57% 58%' }),
      sprint: css(layer, {
        opacity: 'hidden',
        transform: 'translate(20%, 20%) scale(2)',
        transformOrigin: '57% 58%',
      }),
      highscore: css(layer, {
        opacity: 'hidden',
        transform: 'translate(-10%, -12%) scale(2)',
        transformOrigin: '57% 58%',
      }),
      survival: css(layer, {
        opacity: 'hidden',
        transform: 'translateX(-24%) scale(2)',
        transformOrigin: '57% 58%',
      }),
    },
    sceneAround: css(sceneAround),
    pull: cx(PLANET_COLORS.survival, css(sceneAround)),
    scene: css({ w: 'full', h: 'full', overflow: 'visible' }),
    pullRing: css({ fill: 'none', stroke: '[var(--planet)]' }),
    driftingBubble: css({
      '--float-to': '0 calc(var(--stage) * -60)',
      pos: 'absolute',
      layerStyle: 'bubble',
      borderWidth: 'heavy',
      borderStyle: 'solid',
      borderColor: 'sky.name',
      rounded: 'full',
      animationStyle: 'drift',
      filter: 'blur(0.8px)',
    }),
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
    planets: {
      multiplayer: css(planet, MULTIPLAYER),
      config: css(planet, CONFIG),
    },
    modes: {
      sprint: css(planet, SPRINT),
      highscore: css(planet, HIGHSCORE),
      survival: css(planet, SURVIVAL),
    },
    resting: css(pick),
    picked: css(pick, { transform: 'scale(1.4)' }),
    pickedMode: css(pick, { transform: 'scale(1.2)' }),
    still: css({ w: 'full', h: 'full' }),
    pulsing: css({ w: 'full', h: 'full', animationStyle: 'pulse' }),
    homeBall: css({ pos: 'relative', w: 'full', h: 'full', animationStyle: 'pop', after: 160 }),
    floating: {
      multiplayer: css(floating, { after: 280 }),
      config: css(floating, { after: 340 }),
      sprint: css(floating, { after: 400 }),
      highscore: css(floating, { after: 440 }),
      survival: css(floating, { after: 480 }),
    },
  };
}
