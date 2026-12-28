import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { type LobbyMode, type RoomSummary, roomJoinable } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { lobbyModeName } from '../../../../core/game/mode-names';
import { GOES_FIRST } from '../../../../core/galaxy/galaxy-page';
import { PLANET_OF } from '../../../../core/galaxy/sky-map';
import { Planet } from '../../../../features/planet/planet';
import { PlayerMoon } from '../../../../features/player-moon/player-moon';
import { ORBIT_SCALE, lookOf } from '../../room-look';

const PLAYS = '19%';
const WATCHES = '12%';

const spinning = css.raw({
  animationStyle: 'turn',
  animationPlayState: 'var(--orbiting, running)',
});
const turning = css.raw(spinning, { pos: 'absolute', inset: '0' });
const upright = css.raw(spinning, { w: 'full', h: 'full' });
const backwards = css.raw({ animationDirection: 'reverse' });
const all = css.raw({ pos: 'absolute', inset: '0' });
const unfolding = css.raw(GOES_FIRST, { animationStyle: 'unfold' });
const label = css.raw(unfolding, {
  pos: 'absolute',
  inset: '0',
  display: { base: 'none', _wide: 'flex' },
  flexDir: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '2',
  px: 'onPlanet',
  textAlign: 'center',
});
const onColor = css.raw(label, { color: 'sky.ink' });
const onDark = css.raw(label, { color: 'sky.star' });

@Component({
  selector: 'app-room-planet',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Planet, PlayerMoon],
  host: {
    '[class]': 'styles.root',
    '[style.--orbiting]': "still() ? 'paused' : null",
    'aria-hidden': 'true',
  },
  template: `
    <div [class]="styles.middle">
      <div [class]="styles.planet" [style.width.%]="100 * look().planetShare">
        <div [class]="open() ? styles.look : styles.closedLook">
          <app-planet [name]="planet()" [closeUp]="true" [underText]="true" />
        </div>
        <div [class]="open() ? styles.labels[room().mode] : styles.closedLabel">
          <span [class]="styles.mode">{{ modeName() }}</span>
          <span [class]="styles.name" [style.fontSize]="nameSize()">{{ room().name }}</span>
        </div>
      </div>
    </div>
    <div [class]="open() ? styles.orbit : styles.closedOrbit" [style.transform]="orbit()">
      <svg viewBox="0 0 100 100" [class]="styles.path">
        <circle
          cx="50"
          cy="50"
          r="50"
          stroke-width="1.5"
          stroke-dasharray="5 5"
          vector-effect="non-scaling-stroke"
        />
      </svg>
      <div [class]="landing() ? styles.landingMoons : styles.moons">
        <div
          [class]="look().backwards ? styles.turningBack : styles.turning"
          [style.--turn]="look().turnSeconds + 's'"
        >
          @for (moon of moons(); track $index) {
            <div [class]="styles.moon" [style]="moon.place">
              <div [class]="look().backwards ? styles.upright : styles.uprightBack">
                <app-player-moon
                  [rank]="moon.rank"
                  [letter]="false"
                  [style.transform]="untilted()"
                />
              </div>
            </div>
          }
        </div>
      </div>
    </div>
  `,
})
export class RoomPlanet {
  readonly room = input.required<RoomSummary>();
  readonly still = input(false);
  readonly landing = input(false);

  protected readonly open = computed(() => roomJoinable(this.room()));
  protected readonly nameSize = computed(() => {
    const longestWord = Math.max(
      ...this.room()
        .name.split(' ')
        .map((word) => word.length),
    );
    return `max(9px, ${Math.min(13, 145 / longestWord)}cqw)`;
  });
  protected readonly look = computed(() => lookOf(this.room()));
  protected readonly planet = computed(() => PLANET_OF[this.room().mode]);
  protected readonly modeName = computed(() => lobbyModeName(this.room().mode));
  protected readonly orbit = computed(() => {
    const { tilt, flat } = this.look();
    return `rotate(${tilt}deg) scale(${ORBIT_SCALE}, ${ORBIT_SCALE * flat})`;
  });
  protected readonly untilted = computed(() => {
    const { tilt, flat } = this.look();
    return `scaleY(${1 / flat}) rotate(${-tilt}deg)`;
  });
  protected readonly moons = computed(() => {
    const { players } = this.room();
    return players.map(({ rank, playing }, index) => {
      const angle = ((this.look().firstMoon + (index * 360) / players.length) * Math.PI) / 180;
      const size = playing ? PLAYS : WATCHES;
      return {
        rank,
        place: {
          left: `${50 + 50 * Math.cos(angle)}%`,
          top: `${50 + 50 * Math.sin(angle)}%`,
          width: size,
          height: size,
        },
      };
    });
  });

  protected readonly styles = {
    root: css({ display: 'block', pos: 'relative', w: 'full', aspectRatio: 'round' }),
    orbit: css(all),
    closedOrbit: css(all, { opacity: 'inactive' }),
    moons: css(all, unfolding),
    landingMoons: css(all, GOES_FIRST),
    look: css(all),
    closedLook: css(all, { opacity: 'inactive' }),
    closedLabel: css(onDark),
    path: css(unfolding, {
      w: 'full',
      h: 'full',
      overflow: 'visible',
      fill: 'none',
      stroke: 'sky.line',
    }),
    turning: css(turning),
    turningBack: css(turning, backwards),
    upright: css(upright),
    uprightBack: css(upright, backwards),
    moon: css({
      pos: 'absolute',
      translate: '-50% -50%',
      transitionProperty: 'left, top, width, height',
      transitionDuration: 'pick',
    }),
    middle: css(all, { display: 'grid', placeItems: 'center' }),
    planet: css({
      pos: 'relative',
      aspectRatio: 'round',
      containerType: 'inline-size',
    }),
    labels: {
      standard: css(onDark),
      sprint: css(onColor),
      highscore: css(onColor),
      survival: css(onDark),
    } satisfies Record<LobbyMode, string>,
    mode: css({ textStyle: 'galaxy.roomMode' }),
    name: css({
      textStyle: 'galaxy.roomName',
      lineClamp: '2',
      overflowWrap: 'anywhere',
    }),
  };
}
