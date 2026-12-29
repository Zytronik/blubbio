import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  input,
  resource,
  viewChildren,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import { SOLO_MODES, type ProfileRecords, type PublicProfile } from '@blubbio/shared';
import { css, cx } from 'styled-system/css';
import { spinner } from 'styled-system/recipes';
import { loaded } from '../../core/api/loaded';
import { FriendsStore } from '../../core/channel/friends.store';
import { monthOf } from '../../core/dates/month-of';
import { PLANET_COLORS } from '../../core/galaxy/galaxy-page';
import { PlaceColor } from '../../core/game/place-color';
import { formatPoints, formatResult } from '../../core/game/format-result';
import { formatPlaytime } from '../../core/game/format-time';
import { GAME_MODE_NAMES } from '../../core/game/mode-names';
import { countryFlag, countryName } from '../../core/profiles/country';
import { holdFocus } from '../../core/navigation/hold-focus';
import { whenPressedBeside } from '../../core/navigation/press-beside';
import { FliesAs } from '../../core/profiles/flies-as';
import { OpenProfile, opensANewTab } from '../../core/profiles/open-profile';
import { ProfileFlight } from '../../core/profiles/profile-flight';
import { ProfileService } from '../../core/profiles/profile.service';
import { AdminBadge } from '../../ui/admin-badge/admin-badge';
import { Avatar } from '../../ui/avatar/avatar';
import { FormButton } from '../../ui/form-button/form-button';
import { Elo } from '../../ui/elo/elo';
import { RankBadge } from '../../ui/rank-badge/rank-badge';
import { TryAgain } from '../../ui/try-again/try-again';
import { FriendButton } from '../friend-button/friend-button';
import { Planet } from '../planet/planet';

interface Shown {
  profile: PublicProfile;
  records: ProfileRecords;
}

const LONGEST_BIG_NAME = 8;

const globe = css.raw({
  gridArea: 'globe',
  alignSelf: 'center',
  w: '[10cqw]',
  h: '[10cqw]',
  animationStyle: 'adrift',
  layerStyle: 'floating',
  opacity: '[var(--parts, 1)]',
});
const mode = css.raw({
  display: 'grid',
  gridTemplateColumns: { base: 'auto 1fr', _sideways: 'auto 20cqw' },
  gridTemplateAreas: {
    base: '"globe title" "ranks ranks"',
    _sideways: '"globe title" "globe ranks"',
  },
  justifyContent: 'start',
  alignContent: { base: 'start', _sideways: 'center' },
  columnGap: { base: '8', _sideways: '32' },
  rowGap: { base: '4', _sideways: { _tall: '8', _low: '2' } },
  whiteSpace: 'nowrap',
  animationStyle: 'pop',
});
const leftOnWide = css.raw({
  gridTemplateColumns: { _sideways: '23cqw auto' },
  gridTemplateAreas: { _sideways: '"title globe" "ranks globe"' },
  justifyContent: { _sideways: 'end' },
});
const name = css.raw({
  layerStyle: 'planetTitle',
  rotate: '-3deg',
  transformOrigin: 'left',
  whiteSpace: 'nowrap',
  opacity: '[var(--parts, 1)]',
});

@Component({
  selector: 'app-profile-preview',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    AdminBadge,
    Elo,
    Avatar,
    FliesAs,
    FormButton,
    FriendButton,
    NgTemplateOutlet,
    PlaceColor,
    Planet,
    RankBadge,
    RouterLink,
    TryAgain,
  ],
  host: {
    'data-galaxy': '',
    role: 'dialog',
    'aria-modal': 'true',
    'aria-labelledby': 'previewed-player',
    tabindex: '-1',
    '[class]': 'styles.root',
    '[animate.enter]': 'styles.entering',
    '[animate.leave]': 'flying ? styles.flying : styles.leaving',
    '(document:keydown.escape)': 'escape($event)',
  },
  template: `
    <ng-template #ranks let-places>
      @if (places) {
        <dl [class]="styles.ranks">
          @if (places.globalPlace; as place) {
            <dt [class]="styles.scope">Global</dt>
            <dd [appPlace]="place">#{{ formatPoints(place) }}</dd>
          }
          @if (places.nationalPlace; as place) {
            <dt [class]="styles.scope">National</dt>
            <dd [appPlace]="place">#{{ formatPoints(place) }}</dd>
          }
        </dl>
      }
    </ng-template>
    <div [class]="styles.panel">
      <div [class]="styles.head">
        <h2 id="previewed-player" appFliesAs="name" [class]="titleClass()">{{ username() }}</h2>
        @if (shown(); as player) {
          <div [class]="styles.about">
            @if (player.profile.isAdmin) {
              <app-admin-badge />
            }
            @if (player.records.country; as code) {
              <span [class]="styles.country">
                <img [src]="countryFlag(code)" alt="" [class]="styles.flag" />
                {{ countryName(code) }}
              </span>
            }
            <span [class]="styles.detail">
              {{ formatPlaytime(player.records.playtimeMs) }} played
            </span>
            <span [class]="styles.detail">Joined {{ monthOf(player.profile.joinedAt) }}</span>
          </div>
        }
      </div>
      @if (shown(); as player) {
        <div [class]="styles.cluster">
          <app-avatar
            appFliesAs="picture"
            [url]="player.profile.avatarUrl"
            size="planet"
            [class]="styles.picture"
          />
          <ul role="list" [class]="styles.modes">
            <li [class]="styles.places.ranked">
              <div appFliesAs="ranked" [class]="styles.globes.ranked">
                <app-planet name="ranked" />
              </div>
              <div [class]="styles.title">
                <span [class]="styles.detail">Ranked</span>
                <span [class]="styles.value">
                  @if (standing(); as ranked) {
                    <app-rank-badge [rank]="ranked.rank" size="inline" />
                    <app-elo look="small" [of]="ranked" />
                  } @else {
                    Unranked
                  }
                </span>
              </div>
              <ng-container
                [ngTemplateOutlet]="ranks"
                [ngTemplateOutletContext]="{ $implicit: standing() }"
              />
            </li>
            @for (mode of modes; track mode) {
              @let best = player.records.bests[mode];
              <li [class]="styles.places[mode]">
                <div [appFliesAs]="mode" [class]="styles.globes[mode]">
                  <app-planet [name]="mode" />
                </div>
                <div [class]="styles.title">
                  <span [class]="styles.detail">{{ names[mode] }}</span>
                  <span [class]="styles.value">{{ best ? format(mode, best.result) : '–' }}</span>
                </div>
                <ng-container
                  [ngTemplateOutlet]="ranks"
                  [ngTemplateOutletContext]="{ $implicit: best }"
                />
              </li>
            }
          </ul>
        </div>
      } @else {
        <div [class]="styles.message">
          @if (player.error()) {
            <p role="alert">
              The profile didn't load.
              <app-try-again [pending]="player.isLoading()" (retry)="player.reload()" />
            </p>
          } @else if (player.isLoading()) {
            <span [class]="loading" role="status" aria-label="Loading the profile"></span>
          } @else {
            <p>There's no player called {{ username() }}.</p>
          }
        </div>
      }
      <div [class]="styles.actions">
        @if (shown() && friends.canAsk(username())) {
          <app-friend-button [username]="username()" />
        }
        @if (shown(); as player) {
          <a
            appButton
            size="sm"
            [routerLink]="['/u', username()]"
            (click)="takeOff($event, player.profile)"
            >View profile</a
          >
        }
        <button
          type="button"
          appButton
          tone="secondary"
          size="sm"
          sound="back"
          aria-label="Back"
          (click)="preview.close()"
        >
          <span [class]="styles.escape">esc</span> back
        </button>
      </div>
    </div>
  `,
})
export class ProfilePreview {
  readonly username = input.required<string>();

  protected readonly preview = inject(OpenProfile);
  protected readonly friends = inject(FriendsStore);
  private readonly profiles = inject(ProfileService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  private readonly flight = inject(ProfileFlight);
  private readonly parts = viewChildren(FliesAs);
  protected flying = false;

  protected readonly modes = SOLO_MODES;
  protected readonly names = GAME_MODE_NAMES;
  protected readonly format = formatResult;
  protected readonly formatPoints = formatPoints;
  protected readonly formatPlaytime = formatPlaytime;
  protected readonly countryFlag = countryFlag;
  protected readonly countryName = countryName;
  protected readonly monthOf = monthOf;
  protected readonly loading = spinner();

  protected readonly player = resource({
    params: () => this.username(),
    loader: async ({ params }): Promise<Shown | null> => {
      const [profile, records] = await Promise.all([
        this.profiles.get(params),
        this.profiles.records(params),
      ]);
      return profile && records && { profile, records };
    },
  });
  protected readonly shown = computed(() => loaded(this.player) ?? null);
  protected readonly standing = computed(() => {
    const ranked = this.shown()?.profile.ranked ?? null;
    return ranked === null || ranked.unranked ? null : ranked;
  });

  protected readonly styles = {
    root: css({
      display: 'grid',
      placeItems: 'center',
      pos: 'fixed',
      inset: '0',
      zIndex: '[var(--layer, {zIndex.overlay})]',
      p: '16',
      overflowY: 'auto',
      overscrollBehavior: 'contain',
      bg: 'bg.canvas/60',
      ring: 'none',
    }),
    entering: css({ animation: 'fadeIn' }),
    leaving: css({ animation: 'fadeOutSlow', pointerEvents: 'none' }),
    flying: css({
      animation: 'fadeOut',
      pointerEvents: 'none',
      '--layer': '{zIndex.raised}',
      '--parts': '0',
    }),
    panel: css({
      pos: 'relative',
      containerType: 'inline-size',
      display: 'flex',
      flexDir: 'column',
      gap: { base: '20', _sideways: { _low: '4' } },
      p: { base: '20', _sideways: { _tall: '24', _low: '12' } },
      animation: 'panelIn',
      w: {
        base: '[min(100%, max(380px, calc(var(--stage) * 380)))]',
        _sideways: '[max(640px, calc(var(--stage) * 680))]',
      },
      aspectRatio: { base: 'previewSm', _sideways: { _tall: 'preview', _low: 'auto' } },
      overflow: 'clip',
      rounded: 'card',
      borderWidth: 'thick',
      borderStyle: 'solid',
      borderColor: 'border.subtle',
      bg: 'bg.canvas',
      color: 'fg.default',
      layerStyle: 'farStars',
    }),
    head: css({
      display: 'flex',
      flexWrap: 'wrap',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      gap: '12',
      animationStyle: 'rise',
      after: 120,
    }),
    about: css({
      flexGrow: '1',
      display: 'flex',
      flexDir: 'column',
      alignItems: 'flex-end',
      gap: '4',
      whiteSpace: 'nowrap',
    }),
    name: cx(PLANET_COLORS.multiplayer, css(name, { textStyle: 'galaxy.card' })),
    longName: cx(
      PLANET_COLORS.multiplayer,
      css(name, {
        textStyle: { base: 'galaxy.action', _sideways: 'galaxy.section' },
        letterSpacing: 'tighter',
      }),
    ),
    cluster: css({
      flexGrow: '1',
      display: 'flex',
      flexDir: 'column',
      justifyContent: 'center',
      alignItems: 'center',
      gap: '20',
      pos: 'relative',
    }),
    picture: css({
      w: { base: '[36cqw]', _sideways: '[24cqw]' },
      h: { base: '[36cqw]', _sideways: '[24cqw]' },
      pos: { base: 'relative', _sideways: 'absolute' },
      '--float-time': '8s',
      '--float-to': '0 -4%',
      '--float-tilt': '3deg',
      animationStyle: 'adrift',
      layerStyle: 'floating',
      '--picture': 'var(--parts, 1)',
    }),
    modes: css({
      w: 'full',
      display: 'grid',
      gridTemplateColumns: '1fr 1fr',
      '--hug': '22cqw',
      columnGap: { base: '8', _sideways: '[var(--hug)]' },
      rowGap: { base: '20', _sideways: { _tall: '24', _low: '8' } },
      gridAutoRows: { base: 'auto', _sideways: '1fr' },
    }),
    places: {
      ranked: css(mode, leftOnWide),
      sprint: css(mode),
      highscore: css(mode, leftOnWide),
      survival: css(mode),
    },
    globes: {
      ranked: css(globe, {
        '--float-time': '7s',
        '--float-to': '-4% 9%',
        '--float-tilt': '6deg',
      }),
      sprint: css(globe, {
        '--float-time': '6s',
        '--float-to': '4% -9%',
        '--float-tilt': '8deg',
      }),
      survival: css(globe, {
        '--float-time': '5s',
        '--float-to': '-3% 8%',
        '--float-tilt': '10deg',
      }),
      highscore: css(globe, {
        '--float-time': '9s',
        '--float-to': '4% -8%',
        '--float-tilt': '-7deg',
      }),
    },
    value: css({
      display: 'flex',
      alignItems: 'center',
      gap: '4',
      textStyle: { base: 'galaxy.label', _sideways: 'galaxy.section' },
      fontVariantNumeric: 'tabular-nums',
    }),
    detail: css({ textStyle: 'galaxy.detail', color: 'fg.muted' }),
    title: css({ gridArea: 'title', display: 'flex', flexDir: 'column', gap: '2' }),
    ranks: css({
      gridArea: 'ranks',
      display: 'grid',
      gridTemplateColumns: 'auto auto',
      justifyContent: 'start',
      columnGap: { base: '8', _sideways: '16' },
      alignItems: 'baseline',
      textStyle: { base: 'galaxy.label', _sideways: 'galaxy.lead' },
      fontWeight: 'extrabold',
      fontVariantNumeric: 'tabular-nums',
    }),
    scope: css({
      textStyle: { base: 'galaxy.detail', _sideways: 'galaxy.lead' },
      color: 'fg.muted',
    }),
    country: css({ display: 'flex', alignItems: 'center', gap: '8', textStyle: 'galaxy.detail' }),
    flag: css({ h: '[1em]', rounded: 'sm' }),
    message: css({
      flexGrow: '1',
      display: 'grid',
      placeItems: 'center',
      textAlign: 'center',
      textStyle: 'galaxy.lead',
    }),
    actions: css({
      display: 'flex',
      flexWrap: 'wrap',
      justifyContent: 'flex-end',
      alignItems: 'center',
      gap: '12',
    }),
    escape: css({ display: { base: 'none', _wide: { base: 'inline', _touch: 'none' } } }),
  };
  protected readonly titleClass = computed(() =>
    this.username().length > LONGEST_BIG_NAME ? this.styles.longName : this.styles.name,
  );

  constructor() {
    holdFocus(() => this.host);
    whenPressedBeside(() => this.preview.close());
  }

  protected takeOff(click: MouseEvent, profile: PublicProfile): void {
    if (opensANewTab(click)) return;
    this.flying = true;
    this.flight.leaveFor(
      profile,
      new Map(this.parts().map((part) => [part.appFliesAs(), part.element])),
    );
  }

  protected escape(event: Event): void {
    if (event instanceof KeyboardEvent && event.repeat) return;
    event.preventDefault();
    this.preview.close();
  }
}
