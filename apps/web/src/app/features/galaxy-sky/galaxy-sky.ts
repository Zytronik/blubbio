import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { SOLO_MODES, type SoloMode } from '@blubbio/shared';
import { css, cx } from 'styled-system/css';
import { Galaxy, MULTI_PLACES, type PlanetName, type SkyBody } from '../../core/galaxy/galaxy';
import { PLANET_COLORS, SWELLS_SOFTLY, TAKES_ITS_TIME } from '../../core/galaxy/galaxy-page';
import {
  BACKDROPS,
  BODIES,
  CLOSE_UPS,
  CONSTELLATIONS,
  FLOWN_PAST,
  FLUNG_BUBBLES,
  HOME,
  HOME_SIZE,
  LAYERS,
  MENU_ORBITS,
  ORBITS,
  PASSED_BUBBLES,
  PICKED_IN_A_GROUP,
  PLANET_SIZE,
  PULLED_BUBBLES,
  PULL_RINGS,
  STATION,
  STATION_FROM_AFAR,
  STATION_NEAR_THE_WINDOW,
  STATION_SIZE,
  placeAt,
  placeOf,
  sceneOf,
} from '../../core/galaxy/sky-map';
import { Ball } from '../../ui/ball/ball';
import { Planet } from '../planet/planet';
import { SignalStation } from '../signal-station/signal-station';

const layerBehind = css.raw(TAKES_ITS_TIME, {
  pos: 'absolute',
  inset: '0',
  zIndex: 'behind',
  overflow: 'hidden',
  pointerEvents: 'none',
  display: 'flex',
  justifyContent: 'center',
  alignItems: { base: 'flex-start', _wide: 'center' },
});
const sky = css.raw(layerBehind, { bg: 'bg.canvas' });
const flight = css.raw({
  transitionProperty: 'transform, opacity',
  transitionDuration: 'flight',
  transitionTimingFunction: 'flight',
});
const layer = css.raw(flight, { pos: 'absolute', inset: '0', w: 'full', h: 'full' });
const placed = css.raw(flight, {
  pos: 'absolute',
  start: '0',
  insetBlockStart: '0',
  transform: { base: 'var(--narrow)', _wide: 'var(--wide)' },
});
const stage = css.raw({
  pos: 'relative',
  flexShrink: '0',
  stageW: { base: 390, _wide: 1440 },
  stageH: { base: 844, _wide: 900 },
});
const sceneAround = css.raw(placed, { stageW: 1440, stageH: 900 });
const planet = css.raw(placed, {
  stageW: 200,
  stageH: 200,
  animationStyle: 'drift',
  layerStyle: 'floating',
});
const RANKED = css.raw({
  '--float-time': '6.5s',
  '--float-to': '0 -11px',
  '--float-tilt': '6deg',
});
const ROOMS = css.raw({
  transitionDuration: '{durations.flight}, {durations.pick}',
  '--float-time': '8.5s',
  '--float-to': '6px 5px',
  '--float-tilt': '-6deg',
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

const INSIDE: Readonly<Record<PlanetName, readonly SkyBody[]>> = {
  multiplayer: MULTI_PLACES,
  singleplayer: SOLO_MODES,
  config: ['config'],
};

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
  imports: [Ball, Planet, SignalStation],
  template: `
    @let view = galaxy.sky();
    @let passing = galaxy.passing();
    @if (galaxy.view()) {
      <div
        data-galaxy
        aria-hidden="true"
        [class]="passing ? styles.pinnedSky : styles.sky"
        [animate.leave]="styles.leaving"
      >
        <div
          [class]="styles.farStars"
          [style.transform]="backdrops[view].farStars + (passing ? ' scale(1.1)' : '')"
        ></div>
        <div
          [class]="styles.nearStars"
          [style.transform]="backdrops[view].nearStars + (passing ? ' scale(1.3)' : '')"
        >
          <div [class]="styles.sparks"></div>
        </div>
        <div
          [class]="styles.stage + (galaxy.settled() ? '' : ' ' + swellsSoftly)"
          [style]="passing && flownPast[passing][view]"
        >
          <div [class]="styles.horizon" [style.transform]="backdrops[view].horizon"></div>
          <div [class]="styles.shown" [style]="layers.welcome[view]">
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
          <div [class]="styles.shown" [style]="layers.start[view]">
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
          @for (orbit of menuOrbits; track orbit) {
            <div [class]="styles.shown" [style]="orbit.layer[view]">
              <svg viewBox="0 0 1440 900" [class]="styles.wide">
                <ellipse
                  [attr.cx]="orbit.x"
                  [attr.cy]="orbit.y"
                  [attr.rx]="orbit.rx"
                  [attr.ry]="orbit.ry"
                  [attr.transform]="'rotate(' + orbit.tilt + ' ' + orbit.x + ' ' + orbit.y + ')'"
                  stroke-width="2"
                  [class]="styles.orbit"
                />
              </svg>
            </div>
          }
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
          @for (body of bodies; track body) {
            @let picked = pickedBodies().includes(body);
            @let resting = body === 'ranked' && view === body;
            <div
              [class]="body === 'rooms' ? roomsLook() : styles.bodies[body]"
              [style]="bodyAt[body][view]"
              [style.animation-play-state]="resting ? 'paused' : null"
            >
              <div
                [class]="styles.pick"
                [style.scale]="picked ? (body === 'config' ? pickedAlone : pickedInAGroup) : null"
              >
                <div [class]="view === 'survival' && body === view ? styles.pulsing : styles.still">
                  <div
                    [class]="styles.floating[body]"
                    [style.animation-play-state]="resting ? 'running, running, paused' : null"
                  >
                    <app-planet [name]="body" [picked]="picked" [closeUp]="view === body" />
                  </div>
                </div>
              </div>
            </div>
          }
        </div>
      </div>
      <div
        data-galaxy
        aria-hidden="true"
        [class]="passing ? styles.pinnedStationLayer : styles.stationLayer"
        [animate.leave]="styles.leaving"
      >
        <div [class]="styles.stationStage">
          <div [class]="styles.station" [style]="stationPlace()">
            <div [class]="styles.stationArrives">
              <app-signal-station [open]="passing === 'notifications'" />
            </div>
          </div>
        </div>
      </div>
    }
  `,
})
export class GalaxySky {
  protected readonly galaxy = inject(Galaxy);
  protected readonly flownPast = FLOWN_PAST;
  protected readonly bodies: readonly SkyBody[] = [...MULTI_PLACES, 'config', ...SOLO_MODES];
  protected readonly pickedBodies = computed<readonly SkyBody[]>(() => {
    if (this.galaxy.sky() === 'rooms') return ['rooms'];
    if (!this.galaxy.arrived()) return [];
    switch (this.galaxy.view()) {
      case 'start':
        return INSIDE[this.galaxy.picked()];
      case 'solo':
        return [this.galaxy.pickedMode()];
      case 'multi':
        return [this.galaxy.pickedPlace()];
      default:
        return [];
    }
  });
  protected readonly roomsLook = computed(() => {
    const view = this.galaxy.sky();
    if (view === 'multi') return this.styles.roomsBack;
    return view === 'rooms' && this.galaxy.settled()
      ? this.styles.roomsFloatStartsOver
      : this.styles.bodies.rooms;
  });
  protected readonly swellsSoftly = SWELLS_SOFTLY;
  protected readonly pickedAlone = 1.4;
  protected readonly pickedInAGroup = PICKED_IN_A_GROUP;
  protected readonly backdrops = BACKDROPS;
  protected readonly layers = LAYERS;
  protected readonly menuOrbits = MENU_ORBITS;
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
  private readonly stationOpen = placeAt(STATION, STATION_SIZE);
  private readonly stationNearTheWindow = placeAt(STATION_NEAR_THE_WINDOW, STATION_SIZE);
  private readonly stationFromAfar = placeOf(STATION_FROM_AFAR, STATION_SIZE);
  protected readonly stationPlace = computed(() => {
    const place = this.stationFromAfar[this.galaxy.sky()];
    switch (this.galaxy.passing()) {
      case 'notifications':
        return this.stationOpen;
      case 'download':
        return this.stationNearTheWindow;
      case 'profile':
        return { ...place, opacity: '0' };
      default:
        return place;
    }
  });
  protected readonly bodyAt = {
    ranked: placeOf(BODIES.ranked, PLANET_SIZE),
    rooms: placeOf(BODIES.rooms, PLANET_SIZE),
    config: placeOf(BODIES.config, PLANET_SIZE),
    sprint: placeOf(BODIES.sprint, PLANET_SIZE),
    highscore: placeOf(BODIES.highscore, PLANET_SIZE),
    survival: placeOf(BODIES.survival, PLANET_SIZE),
  };

  protected readonly styles = {
    sky: css(sky),
    pinnedSky: css(sky, { pos: 'fixed' }),
    stationLayer: css(layerBehind),
    pinnedStationLayer: css(layerBehind, { pos: { base: 'absolute', _wide: 'fixed' } }),
    leaving: css({ animation: 'fadeOut' }),
    farStars: css(flight, { layerStyle: 'farStars', pos: 'absolute', inset: '0' }),
    nearStars: css(flight, { layerStyle: 'nearStars', pos: 'absolute', inset: '0' }),
    sparks: css({ layerStyle: 'sparks', w: 'full', h: 'full', animation: 'twinkle' }),
    stage: css(stage, {
      transform: { base: 'var(--narrow, none)', _wide: 'var(--wide, none)' },
      transformOrigin: '0 0',
      transitionProperty: 'transform, opacity',
      transitionDuration: '{durations.flight}, 0.8s',
      transitionTimingFunction: 'flight',
    }),
    stationStage: css(stage),
    station: css(placed, { stageW: 160, stageH: 160 }),
    stationArrives: css({ w: 'full', h: 'full', animationStyle: 'pop', after: 520 }),
    horizon: css(flight, {
      pos: 'absolute',
      stageX: { base: -785, _wide: -260 },
      stageY: { base: 640, _wide: 560 },
      stageW: 1960,
      stageH: 1960,
      rounded: 'full',
      bg: 'sky.horizon',
      animationStyle: 'ascend',
    }),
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
    bodies: {
      ranked: css(planet, RANKED),
      rooms: css(planet, ROOMS),
      config: css(planet, CONFIG),
      sprint: css(planet, SPRINT),
      highscore: css(planet, HIGHSCORE),
      survival: css(planet, SURVIVAL),
    },
    pick: css({
      w: 'full',
      h: 'full',
      transitionProperty: 'scale',
      transitionDuration: 'pick',
      transitionTimingFunction: 'var(--swell, {easings.spring})',
    }),
    roomsBack: css(planet, ROOMS, { transitionDelay: { _wide: '0s, {durations.pick}' } }),
    roomsFloatStartsOver: css(planet, ROOMS, { animation: 'none' }),
    still: css({ w: 'full', h: 'full' }),
    pulsing: css({ w: 'full', h: 'full', animationStyle: 'pulse' }),
    homeBall: css({ pos: 'relative', w: 'full', h: 'full', animationStyle: 'pop', after: 160 }),
    floating: {
      ranked: css(floating, { after: 280 }),
      rooms: css(floating, { after: 310 }),
      config: css(floating, { after: 340 }),
      sprint: css(floating, { after: 400 }),
      highscore: css(floating, { after: 440 }),
      survival: css(floating, { after: 480 }),
    },
  };
}
