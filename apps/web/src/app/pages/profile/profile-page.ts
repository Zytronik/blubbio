import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  resource,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import {
  type ProfileStats,
  type PublicProfile,
  type RankedStats,
  SOLO_MODES,
} from '@blubbio/shared';
import { css, cx } from 'styled-system/css';
import { loaded } from '../../core/api/loaded';
import { Galaxy } from '../../core/galaxy/galaxy';
import { LEAVING, PLANET_COLORS } from '../../core/galaxy/galaxy-page';
import { arrivals } from '../../core/motion/arrivals';
import { BackKey } from '../../core/navigation/back-key';
import { WayBack } from '../../core/navigation/way-back';
import { ProfileFlight } from '../../core/profiles/profile-flight';
import { ProfileService } from '../../core/profiles/profile.service';
import { BackLink } from '../../features/back-link/back-link';
import { KeyHints } from '../../ui/key-hints/key-hints';
import { TryAgain } from '../../ui/try-again/try-again';
import type { Ranking } from '../../ui/ranking-places/ranking-places';
import type { ChapterMode } from './features/mode-chapter/mode-chapter';
import { ModeTabs } from './features/mode-tabs/mode-tabs';
import { ProfileHead } from './features/profile-head/profile-head';
import { RankedChapter } from './features/ranked-chapter/ranked-chapter';
import { SoloChapter } from './features/solo-chapter/solo-chapter';

interface Shown {
  profile: PublicProfile;
  stats: ProfileStats;
}

function firstPlayed({ ranked, solo }: ProfileStats): ChapterMode {
  if (ranked.standing) return 'ranked';
  return SOLO_MODES.find((mode) => solo[mode].best) ?? 'ranked';
}

function rankedRanking(
  { standing, players, nationalPlayers }: RankedStats,
  country: string | null,
): Ranking | null {
  if (!standing) return null;
  const { globalPlace, nationalPlace } = standing;
  return { globalPlace, nationalPlace, players, nationalPlayers, country };
}

const banner = css.raw({
  pos: 'absolute',
  insetX: '0',
  insetBlockStart: '0',
  w: 'full',
  stageH: { base: 140, _wide: 190 },
  objectFit: 'cover',
  maskImage: '[linear-gradient(to top, transparent, black)]',
});

@Component({
  selector: 'app-profile-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BackLink, KeyHints, ModeTabs, ProfileHead, RankedChapter, SoloChapter, TryAgain],
  host: {
    'data-galaxy': '',
    '[class]': 'styles.page',
    '[animate.leave]': 'styles.leaving',
    '(document:keydown)': 'backKey.handle($event, back)',
  },
  template: `
    @let found = shown();
    @let known = found?.profile ?? arrival()?.profile ?? null;
    @if (known?.bannerUrl; as bannerUrl) {
      <img
        [src]="bannerUrl"
        alt=""
        [class]="bannerLoaded() ? styles.banner : styles.noBanner"
        [style.--unfolds]="bannerEntrance(0)"
        (load)="bannerLoaded.set(true)"
      />
    }
    <main [class]="styles.stage">
      <app-profile-head
        [username]="username()"
        [profile]="known"
        [arrivesFrom]="arrival()?.from ?? null"
        [stats]="found?.stats ?? null"
      >
        @if (player.error()) {
          <p role="alert" [class]="styles.message">
            The profile didn't load.
            <app-try-again [pending]="player.isLoading()" (retry)="player.reload()" />
          </p>
        } @else if (player.isLoading()) {
          <span [class]="styles.hidden" role="status" aria-label="Loading the profile"></span>
        } @else if (!found) {
          <p [class]="styles.message">There's no player called {{ username() }}.</p>
        }
      </app-profile-head>
      <div [class]="styles.modes">
        @if (found || (planetsFrom() && player.isLoading())) {
          <app-mode-tabs
            [rankings]="rankings()"
            [arrivesFrom]="planetsFrom()"
            [selected]="picked()"
            (selectedChange)="chosen.set($event)"
            [class]="planetsFrom() ? '' : styles.rising"
            [style.--after]="entrance(1)"
          />
        }
        @if (found) {
          @let username = found.profile.username;
          @for (mode of [picked()]; track mode) {
            @if (mode === 'ranked') {
              <app-ranked-chapter
                [username]="username"
                [stats]="found.stats.ranked"
                [ranking]="rankings()?.ranked ?? null"
                [class]="styles.chapter"
                [style.--after]="chapterEntrance(2)"
              />
            } @else if (mode) {
              <app-solo-chapter
                [username]="username"
                [mode]="mode"
                [stats]="found.stats.solo[mode]"
                [class]="styles.chapter"
                [style.--after]="chapterEntrance(2)"
              />
            }
          }
        }
      </div>
      <div [class]="styles.keys">
        <div [class]="styles.keyStage">
          <app-key-hints [enter]="null">
            <app-back-link [path]="back" [class]="styles.backLink" />
          </app-key-hints>
        </div>
      </div>
    </main>
  `,
})
export class ProfilePage {
  readonly username = input.required<string>();

  private readonly router = inject(Router);
  private readonly profiles = inject(ProfileService);
  protected readonly backKey = inject(BackKey);

  protected readonly back = inject(WayBack).from(
    this.router.currentNavigation()?.previousNavigation?.finalUrl ?? null,
  );
  private readonly flight = inject(ProfileFlight);
  private readonly head = viewChild.required(ProfileHead);
  protected readonly arrival = computed(() => this.flight.arrivalAt(this.username()));
  protected readonly planetsFrom = computed(() => {
    const from = this.arrival()?.from;
    return from?.has('ranked') ? from : null;
  });
  protected readonly player = resource({
    params: () => this.username(),
    loader: async ({ params }): Promise<Shown | null> => {
      const [profile, stats] = await Promise.all([
        this.profiles.get(params),
        this.profiles.stats(params),
      ]);
      return profile && stats && { profile, stats };
    },
  });
  protected readonly shown = computed(() => loaded(this.player) ?? null);
  protected readonly chosen = linkedSignal({
    source: this.username,
    computation: (): ChapterMode | null => null,
  });
  protected readonly picked = computed((): ChapterMode | null => {
    const found = this.shown();
    return this.chosen() ?? (found && firstPlayed(found.stats));
  });
  protected readonly rankings = computed((): Record<ChapterMode, Ranking | null> | null => {
    const found = this.shown();
    if (!found) return null;
    const { ranked, solo, country } = found.stats;
    return {
      ranked: rankedRanking(ranked, country),
      sprint: solo.sprint.best,
      highscore: solo.highscore.best,
      survival: solo.survival.best,
    };
  });
  protected readonly entrance = arrivals(() => void this.shown());
  protected readonly chapterEntrance = arrivals(() => [this.shown(), this.picked()]);
  protected readonly bannerLoaded = signal(false);
  protected readonly bannerEntrance = arrivals(() => void this.bannerLoaded());

  protected readonly styles = {
    page: cx(
      PLANET_COLORS.multiplayer,
      css({ display: 'flex', justifyContent: 'center', overflowX: 'clip' }),
    ),
    leaving: css(LEAVING, { insetBlockStart: '[var(--scrolled)]', animation: 'fadeOut' }),
    banner: css(banner, { animationStyle: 'unfold' }),
    noBanner: css(banner, { opacity: 'hidden' }),
    stage: css({
      pos: 'relative',
      display: 'flex',
      flexDir: 'column',
      stageW: { base: 390, sm: 620, _wide: 1440 },
      maxW: 'full',
      minH: 'screen',
      stagePt: { base: 96, sm: 104, _wide: 46 },
      stagePb: { base: 60, _wide: 110 },
      stagePs: { base: 20, _wide: 60 },
      stagePe: { base: 20, _wide: 60 },
      stageGap: { base: 32, _wide: 24 },
    }),
    message: css({ textStyle: 'galaxy.lead', animationStyle: 'rise' }),
    hidden: css({ srOnly: true }),
    modes: css({ display: 'flex', flexDir: 'column', stageGap: { base: 20, _wide: 16 } }),
    rising: css({ animationStyle: 'rise' }),
    chapter: css({ display: 'block', animationStyle: 'rise' }),
    keys: css({
      display: { _wide: 'flex' },
      justifyContent: 'center',
      pos: { _wide: 'fixed' },
      insetX: '0',
      insetBlockEnd: '0',
      zIndex: 'raised',
      pointerEvents: 'none',
      stageH: { _wide: 64 },
      bgImage: { _wide: 'linear-gradient(transparent, {colors.bg.canvas} 70%)' },
    }),
    keyStage: css({ pos: { _wide: 'relative' }, stageW: { _wide: 1440 } }),
    backLink: css({ display: 'flex', rounded: 'full', bg: 'bg.canvas', pointerEvents: 'auto' }),
  };

  constructor() {
    inject(Galaxy).showWhileOpen('profile');
    effect(() => {
      const username = this.username();
      untracked(() => this.flight.arrivedAt(username));
    });
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    inject(DestroyRef).onDestroy(() => {
      this.takeOff(host);
      host.style.setProperty('--scrolled', `${-scrollY}px`);
    });
  }

  private takeOff(host: HTMLElement): void {
    this.flight.leave();
    if (this.router.url !== this.back) return;
    const flies = this.flight.flyHome(this.username(), this.head().picture().nativeElement);
    if (flies) host.style.setProperty('--picture', '0');
  }
}
