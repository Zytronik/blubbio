import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
  viewChild,
} from '@angular/core';
import type { LobbyMode, RoomPlayer } from '@blubbio/shared';
import { css } from 'styled-system/css';
import type { Spot } from '../../../../core/galaxy/galaxy';
import { GOES_FIRST } from '../../../../core/galaxy/galaxy-page';
import { fitted, units } from '../../../../core/galaxy/sky-map';
import { countryFlag, countryName } from '../../../../core/profiles/country';
import { inkOnRank } from '../../../../core/ranked/rank-color';
import { PlayerName } from '../../../../features/player-name/player-name';
import { FormButton } from '../../../../ui/form-button/form-button';
import { RankBadge } from '../../../../ui/rank-badge/rank-badge';
import { type Entrance, SeatMoon } from '../seat-moon/seat-moon';

const NAME_SIZE = { largest: 40, wholeLine: 380 };
const ON_RIM = { base: 118, _wide: 256 };
const SMALL_SHARE = 0.52;

const WORDS_AFTER: Readonly<Record<Entrance, string | null>> = {
  popping: null,
  flying: null,
  late: '150ms',
  changing: '250ms',
};

const openSeat = css.raw({
  display: 'grid',
  placeItems: 'center',
  w: 'full',
  h: 'full',
  rounded: 'full',
  bg: 'bg.canvas',
  borderWidth: 'heavy',
  borderStyle: 'dashed',
  borderColor: 'sky.name',
  textStyle: 'galaxy.label',
  layerStyle: 'muted',
});
const words = css.raw(GOES_FIRST, {
  animationStyle: 'rise',
  display: 'flex',
  minW: '0',
});
const onPlanet = css.raw(words, {
  pos: 'absolute',
  inset: '0',
  flexDir: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  stageGap: { base: 2, _wide: 8 },
  stagePs: { base: 6, _wide: 26 },
  stagePe: { base: 6, _wide: 26 },
  after: 850,
  textAlign: 'center',
});
const note = css.raw({
  display: 'flex',
  alignItems: 'center',
  gap: '8',
  flexShrink: '0',
  whiteSpace: 'nowrap',
});
const status = css.raw({
  display: 'inline-flex',
  alignItems: 'center',
  gap: '4',
  textStyle: { base: 'galaxy.detail', _wide: 'galaxy.label' },
  whiteSpace: 'nowrap',
});
const halo = css.raw(GOES_FIRST, {
  animationStyle: 'unfold',
  '--unfolds': '850ms',
  pos: 'absolute',
  inset: '0',
  rounded: 'full',
  borderWidth: 'heavy',
  borderStyle: 'solid',
  borderColor: 'sky.star',
  pointerEvents: 'none',
  transitionProperty: 'opacity, scale',
  transitionDuration: 'normal',
  transitionTimingFunction: 'spring',
});

@Component({
  selector: 'app-room-seat',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormButton, NgTemplateOutlet, PlayerName, RankBadge, SeatMoon],
  host: { '[class]': 'styles.root', '[style.--after]': "entrance() === 'late' ? '0ms' : null" },
  template: `
    <div [class]="player()?.playing === false ? styles.watcher : styles.seat">
      @if (player(); as player) {
        @if (player.playing && entrance() === 'changing') {
          <div aria-hidden="true" [class]="styles.noLongerOpen">open seat</div>
        }
        <div [class]="player.playing ? styles.floating : styles.watcherPlace">
          <app-seat-moon [player]="player" [moonsBefore]="moonsBefore()" />
          @if (player.playing) {
            <div
              aria-hidden="true"
              [class]="isReady() ? styles.halo : styles.noHalo"
              [style.--unfolds]="wordsAfter()"
            ></div>
          }
        </div>
        <div [class]="player.playing ? onPlanet() : styles.beside" [style.--after]="wordsAfter()">
          @if (player.playing && player.rank) {
            <app-rank-badge onItsColor size="inline" [rank]="player.rank" [class]="styles.rank" />
          }
          <app-player-name
            [username]="player.username"
            [class]="player.playing ? styles.name : styles.watcherName"
            [style]="nameSize()"
          />
          <span [class]="player.playing ? styles.note : styles.watcherNote">
            @if (player.country; as code) {
              <img [src]="countryFlag(code)" [alt]="countryName(code)" [class]="styles.flag" />
            }
            {{ note() }}
          </span>
          @if (player.playing) {
            <span [class]="isReady() ? styles.ready : styles.notReady" role="status">
              @if (isReady()) {
                <svg viewBox="0 0 24 24" aria-hidden="true" [class]="styles.check">
                  <path d="M5 13l5 5L19 7" />
                </svg>
              }
              {{ player.connected ? (isReady() ? 'Ready' : 'Not ready') : 'Reconnecting…' }}
            </span>
          } @else {
            <ng-container [ngTemplateOutlet]="options" />
          }
        </div>
        @if (player.playing) {
          <div [class]="styles.satellite" [style.--after]="wordsAfter()">
            <ng-container [ngTemplateOutlet]="options" />
          </div>
        }
      } @else {
        <div [class]="styles.open">open seat</div>
      }
    </div>
    <ng-template #options>
      @if (manageable()) {
        <button
          type="button"
          appButton
          tone="secondary"
          size="round"
          [attr.aria-label]="'Options for ' + player()?.username"
          (click)="managed.emit()"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" [class]="styles.dots">
            <circle cx="5" cy="12" r="2.6" />
            <circle cx="12" cy="12" r="2.6" />
            <circle cx="19" cy="12" r="2.6" />
          </svg>
        </button>
      }
    </ng-template>
  `,
})
export class RoomSeat {
  readonly player = input.required<RoomPlayer | null>();
  readonly mode = input.required<LobbyMode>();
  readonly manageable = input(false);
  readonly managed = output();
  readonly moonsBefore = input<ReadonlyMap<string, Spot> | null>(null);

  private readonly moon = viewChild(SeatMoon);
  protected readonly entrance = computed(
    (): Entrance => this.moon()?.entrance() ?? (this.moonsBefore() ? 'late' : 'popping'),
  );
  protected readonly wordsAfter = computed(() => WORDS_AFTER[this.entrance()]);

  moonNow(): [[string, Spot]] | null {
    return this.moon()?.now() ?? null;
  }

  protected readonly countryFlag = countryFlag;
  protected readonly countryName = countryName;
  protected readonly onPlanet = computed(() => {
    const player = this.player();
    return player?.rank && player.connected && inkOnRank(player.rank)
      ? this.styles.inInk
      : this.styles.inLight;
  });
  protected readonly isReady = computed(() => {
    const player = this.player();
    return !!player?.connected && player.ready;
  });
  protected readonly nameSize = computed(() => {
    const size = fitted(this.player()?.username ?? '', NAME_SIZE);
    return {
      '--name': units(size),
      '--name-small': `max(0.8125rem, ${units(size * SMALL_SHARE)})`,
    };
  });
  protected readonly note = computed(() => {
    const player = this.player();
    const globalPlace = player?.places[this.mode()];
    return [
      globalPlace ? `#${globalPlace} global` : player?.isGuest ? 'guest' : 'unranked',
      ...(player && !player.playing && !player.connected ? ['reconnecting…'] : []),
    ].join(' · ');
  });

  protected readonly styles = {
    root: css({ display: 'block', minW: '0' }),
    seat: css({
      pos: 'relative',
      stageW: { base: 134, _wide: 290 },
      stageH: { base: 134, _wide: 290 },
    }),
    watcher: css({ display: 'flex', alignItems: 'center', gap: '8', minW: '0' }),
    floating: css({
      pos: 'relative',
      w: 'full',
      h: 'full',
      animationStyle: 'drift',
      layerStyle: 'floating',
      '--float-to': '0 calc(var(--stage) * -7)',
      '--float-time': '7.5s',
    }),
    watcherPlace: css({ w: 'iconLg', h: 'iconLg', flexShrink: '0' }),
    open: css(openSeat, GOES_FIRST, { animationStyle: 'pop' }),
    noLongerOpen: css(openSeat, {
      pos: 'absolute',
      inset: '0',
      animation: 'fadeOut {durations.normal} both',
    }),
    rank: css({ textStyle: { base: 'galaxy.label', _wide: 'galaxy.section' } }),
    inLight: css(onPlanet, { color: 'sky.star' }),
    inInk: css(onPlanet, { color: 'sky.ink' }),
    beside: css(words, { flex: '1', alignItems: 'center', gap: '8' }),
    name: css({
      textStyle: 'galaxy.roomName',
      fontSize: { base: '[var(--name-small)]', _wide: '[var(--name)]' },
      maxW: 'full',
    }),
    watcherName: css({ textStyle: 'galaxy.row', minW: '0' }),
    flag: css({ w: '[1.5em]', h: '[1em]', flexShrink: '0', objectFit: 'contain' }),
    note: css(note, { textStyle: { base: 'galaxy.detail', _wide: 'galaxy.label' } }),
    watcherNote: css(note, { flexGrow: '1', textStyle: 'galaxy.label', layerStyle: 'muted' }),
    satellite: css(GOES_FIRST, {
      pos: 'absolute',
      stageX: ON_RIM,
      stageY: ON_RIM,
      translate: '-50% -50%',
      rounded: 'full',
      bg: 'bg.canvas',
      animationStyle: 'pop',
      after: 850,
    }),
    halo: css(halo, { scale: '1.08' }),
    noHalo: css(halo, { scale: '0.94', opacity: 'hidden' }),
    ready: css(status),
    notReady: css(status, { opacity: 'muted' }),
    check: css({
      w: 'spinner',
      h: 'spinner',
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: 'heavy',
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
    }),
    dots: css({ w: 'spinner', h: 'spinner', fill: 'currentColor' }),
  };
}
