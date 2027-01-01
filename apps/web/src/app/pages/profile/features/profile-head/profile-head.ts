import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  input,
  viewChild,
} from '@angular/core';
import type { ProfileStats, PublicProfile } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { FriendsStore } from '../../../../core/channel/friends.store';
import { monthOf } from '../../../../core/dates/month-of';
import { fitted } from '../../../../core/galaxy/sky-map';
import { units } from '../../../../core/galaxy/stage';
import { counted } from '../../../../core/game/format-result';
import { formatPlaytime } from '../../../../core/game/format-time';
import { arrivals } from '../../../../core/motion/arrivals';
import { countryFlag, countryName } from '../../../../core/profiles/country';
import { LandsFrom } from '../../../../core/profiles/lands-from';
import type { Departure } from '../../../../core/profiles/profile-flight';
import { FriendButton } from '../../../../features/friend-button/friend-button';
import { AdminBadge } from '../../../../ui/admin-badge/admin-badge';
import { Avatar } from '../../../../ui/avatar/avatar';

const NAME = { largest: 64, wholeLine: 980 };
const NAME_ON_A_PHONE = { largest: 44, wholeLine: 560 };
const planet = css.raw({
  w: 'full',
  h: 'full',
  '--planet': '{colors.mode.multiplayer}',
  '--float-time': '9s',
  '--float-to': '0 -5px',
  '--float-tilt': '3deg',
  layerStyle: 'floating',
});
const picture = css.raw({ pos: 'relative', display: 'block', w: 'full', h: 'full' });
const name = css.raw({
  textStyle: 'galaxy.page',
  fontSize: { base: '[var(--name-small)]', _wide: '[var(--name)]' },
  whiteSpace: { _wide: 'nowrap' },
  overflowWrap: 'anywhere',
  maxW: 'full',
  alignSelf: 'flex-start',
});

@Component({
  selector: 'app-profile-head',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AdminBadge, Avatar, FriendButton, LandsFrom],
  host: { '[class]': 'styles.root' },
  template: `
    <div #picture [appLandsFrom]="arrivesFrom()?.get('picture') ?? null" [class]="styles.place">
      <div [class]="arrivesFrom() ? styles.landingPlanet : styles.planet">
        <div [class]="styles.ring"></div>
        @if (profile(); as profile) {
          <app-avatar
            [url]="profile.avatarUrl"
            size="planet"
            [class]="arrivesFrom() ? styles.picture : styles.loadedPicture"
          />
        }
      </div>
    </div>
    <div [class]="styles.words">
      @let nameFrom = arrivesFrom()?.get('name') ?? null;
      <h1
        [appLandsFrom]="nameFrom"
        [class]="nameFrom ? styles.landingName : styles.name"
        [attr.data-name]="name()"
        [style]="nameSize()"
      >
        {{ name() }}
      </h1>
      <div [class]="styles.below">
        @let player = stats() && profile();
        @if (player) {
          <div [class]="styles.facts" [style.--after]="arrival(0)">
            @if (player.isAdmin) {
              <app-admin-badge />
            }
            @if (stats()?.country; as code) {
              <span [class]="styles.country">
                <img [src]="countryFlag(code)" alt="" [class]="styles.flag" />
                {{ countryName(code) }}
              </span>
            }
            <span [class]="styles.quiet">Joined {{ monthOf(player.joinedAt) }}</span>
            @if (played(); as played) {
              <span [class]="styles.quiet">{{ played }}</span>
            }
          </div>
          @if (friends.canAsk(player.username)) {
            <app-friend-button
              [username]="player.username"
              [class]="styles.friend"
              [style.--after]="arrival(1)"
            />
          }
        } @else {
          <ng-content />
        }
      </div>
    </div>
  `,
})
export class ProfileHead {
  readonly username = input.required<string>();
  readonly profile = input.required<PublicProfile | null>();
  readonly stats = input.required<ProfileStats | null>();
  readonly arrivesFrom = input<Departure['from'] | null>(null);
  readonly picture = viewChild.required<ElementRef<HTMLElement>>('picture');

  protected readonly arrival = arrivals(() => void this.stats());
  protected readonly friends = inject(FriendsStore);
  protected readonly countryFlag = countryFlag;
  protected readonly countryName = countryName;
  protected readonly monthOf = monthOf;
  protected readonly name = computed(() => this.profile()?.username ?? this.username());
  protected readonly nameSize = computed(() => ({
    '--name': units(fitted(this.name(), NAME)),
    '--name-small': units(fitted(this.name(), NAME_ON_A_PHONE)),
  }));
  protected readonly played = computed(() => {
    const totals = this.stats()?.totals;
    if (!totals?.games) return null;
    return `${counted(totals.games, 'game')} in ${formatPlaytime(totals.playtimeMs)}`;
  });

  protected readonly styles = {
    root: css({
      display: 'flex',
      flexDir: { base: 'column', sm: 'row' },
      alignItems: { base: 'flex-start', sm: 'flex-end' },
      stageGap: { base: 24, _wide: 40 },
    }),
    place: css({
      pos: 'relative',
      flexShrink: '0',
      stageW: { base: 90, sm: 110, _wide: 120 },
      stageH: { base: 90, sm: 110, _wide: 120 },
    }),
    planet: css(planet, { animationStyle: 'adrift', after: 380 }),
    landingPlanet: css(planet, { animationStyle: 'drift' }),
    picture: css(picture),
    loadedPicture: css(picture, { animation: 'fadeIn' }),
    ring: css({
      pos: 'absolute',
      inset: '0',
      animation: 'fadeIn',
      rounded: 'full',
      layerStyle: 'planetRing',
      bg: 'bg.surface',
    }),
    words: css({
      flex: '1',
      display: 'flex',
      flexDir: 'column',
      stageGap: { base: 14, _wide: 12 },
      minW: '0',
    }),
    name: css(name, { animationStyle: 'rise', after: 440 }),
    landingName: css(name, {
      _before: {
        content: 'attr(data-name) / ""',
        pos: 'absolute',
        translate: 'calc(var(--stage) * 12) calc(var(--stage) * 12)',
        zIndex: 'behind',
        color: 'mode.multiplayer',
        animation: 'fadeOutSlow',
      },
    }),
    below: css({
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: { base: 'flex-start', sm: 'center' },
      justifyContent: 'space-between',
      columnGap: '24',
      rowGap: '16',
      minH: 'control',
    }),
    facts: css({
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'center',
      stageColumnGap: 28,
      rowGap: '8',
      textStyle: 'galaxy.row',
      fontWeight: 'extrabold',
      animationStyle: 'rise',
    }),
    quiet: css({ color: 'fg.muted' }),
    friend: css({ animationStyle: 'rise' }),
    country: css({ display: 'flex', alignItems: 'center', gap: '8' }),
    flag: css({ h: '[1em]', rounded: 'sm' }),
  };
}
