import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  effect,
  inject,
  linkedSignal,
  resource,
  signal,
  untracked,
  viewChild,
  viewChildren,
} from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import type { Ms } from '@blubbio/game';
import { type RoomSummary, defaultRoomSettings, roomJoinable } from '@blubbio/shared';
import { css, cx } from 'styled-system/css';
import { spinner } from 'styled-system/recipes';
import { MenuSound } from '../../core/audio/menu-sound';
import { AuthStore } from '../../core/auth/auth.store';
import { checkForm, rule } from '../../core/forms/validators';
import { Galaxy, type Spot, onScreen } from '../../core/galaxy/galaxy';
import {
  CORNER,
  CORNER_BUTTON,
  GOES_FIRST,
  GALAXY_PAGE_STYLES,
  LEAVING,
  PAPER,
  PLANET_COLORS,
} from '../../core/galaxy/galaxy-page';
import { RoomFlight, type RoomPlaces, onStage } from '../../core/galaxy/room-flight';
import { PLANET_OF, smallRoomInTheMenu } from '../../core/galaxy/sky-map';
import { units } from '../../core/galaxy/stage';
import { PlayDevice } from '../../core/game/play-device';
import { mediaMatches } from '../../core/media/media-matches';
import { holdMidway, isEndless } from '../../core/motion/hold-midway';
import { BackKey, dialogOpen, isTextField } from '../../core/navigation/back-key';
import { previousPage } from '../../core/navigation/way-back';
import { FirstTapPicks } from '../../core/navigation/first-tap-picks';
import { RoomsStore } from '../../core/rooms/rooms.store';
import { BackLink } from '../../features/back-link/back-link';
import { FormButton } from '../../ui/form-button/form-button';
import { FieldControl, FormField } from '../../ui/form-field/form-field';
import { KeyHints } from '../../ui/key-hints/key-hints';
import { ModeTitle } from '../../ui/mode-title/mode-title';
import { PlayBlocked } from '../../ui/play-blocked/play-blocked';
import { TryAgain } from '../../ui/try-again/try-again';
import { PICK_MS } from '../../../../theme/durations';
import { WIDE_SCREEN } from '../../../../theme/screens';
import { RoomDetails } from './features/room-details/room-details';
import { RoomPages, type Way } from './ui/room-pages/room-pages';
import { RoomPlanet } from './features/room-planet/room-planet';
import {
  type RoomPlace,
  acrossTheField,
  isArrow,
  nextToward,
  placesAround,
  placesFor,
} from './room-places';
import { lookOf } from './room-look';

const MULTIPLAYER = '/multi';
const ROOM = '/rooms/';
const ROOMS_PER_PAGE = 20;
const ROOMS_PER_SMALL_PAGE = 8;
const SMALL_WINDOW = '(max-width: 1199px), (max-height: 700px)';
const PAGE_TURNS: Readonly<Record<string, Way>> = { ArrowRight: 1, ArrowLeft: -1 };

const link = css.raw({
  display: { base: 'flex', _wide: 'block' },
  alignItems: 'center',
  gap: '20',
  w: 'full',
  h: 'full',
  rounded: { _wide: 'full' },
  _flyingBack: {
    animationStyle: 'flyBack',
    '--from': 'var(--home)',
    '--from-scale': 'var(--home-scale)',
  },
});

type ShownPlace = Readonly<Record<`--${string}`, string>>;

interface Arrival {
  entrance: 'flyingOut' | 'sweepingIn' | 'landing';
  style: Readonly<Partial<Record<'--way' | '--after', string>>>;
}

function shownAt({ x, y, radius }: RoomPlace, shownRadius: number, room: RoomSummary): ShownPlace {
  const grown = radius / shownRadius;
  const away = (spot: Spot): string =>
    `${units((spot.x - x) / grown)} ${units((spot.y - y) / grown)}`;
  const scaled = ({ size }: Spot): string => `${size / (2 * radius * lookOf(room).planetShare)}`;
  const from = smallRoomInTheMenu(PLANET_OF[room.mode], 'picked');
  const home = smallRoomInTheMenu(PLANET_OF[room.mode], 'resting');
  return {
    '--from': away(from),
    '--from-scale': scaled(from),
    '--home': away(home),
    '--home-scale': scaled(home),
    '--place': `${units(x - shownRadius)} ${units(y - shownRadius)}`,
    '--size': units(2 * shownRadius),
    '--grown': `${grown}`,
    '--across': `${acrossTheField(x)}`,
  };
}

@Component({
  selector: 'app-room-listing-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    BackLink,
    FieldControl,
    FirstTapPicks,
    FormButton,
    FormField,
    KeyHints,
    MenuSound,
    ModeTitle,
    PlayBlocked,
    ReactiveFormsModule,
    RoomDetails,
    RoomPages,
    RoomPlanet,
    RouterLink,
    TryAgain,
  ],
  host: {
    'data-galaxy': '',
    '[class]': 'styles.page',
    '[animate.leave]': 'leaving()',
    '(document:keydown)': 'onKey($event)',
  },
  template: `
    <main [class]="styles.stage + ' ' + color">
      <app-mode-title menu="Multiplayer" name="rooms" [class]="styles.goesFirst" />
      <div [class]="styles.side">
        @if (device.blocker(); as blocker) {
          <app-play-blocked [blocker]="blocker" [canWatch]="true" [class]="styles.blocked" />
        }
        <form data-paper [class]="styles.code" (submit)="$event.preventDefault(); joinByCode()">
          <app-form-field label="Room code">
            <div [class]="styles.codeEntry">
              <input
                appFieldControl
                [formControl]="code"
                autocomplete="off"
                spellcheck="false"
                maxlength="6"
                placeholder="K47HQ2"
                [class]="styles.codeInput"
              />
              <button type="submit" appButton tone="secondary">Join</button>
            </div>
          </app-form-field>
        </form>
        @if (listing()?.length) {
          <div [class]="styles.picked">
            @if (picked(); as room) {
              <app-room-details [room]="room" />
            } @else {
              <p [class]="styles.count">{{ count() }}</p>
              <p [class]="styles.hint">Pick a room to see who is in it.</p>
            }
          </div>
        }
      </div>
      @if (device.canPlay()) {
        <div [class]="styles.openPlace">
          <button
            #openButton
            type="button"
            appMenuSound
            [disabled]="creating()"
            [attr.aria-busy]="creating() || null"
            [class]="styles.open"
            (click)="create()"
          >
            open a room
            @if (creating()) {
              <span aria-hidden="true" [class]="styles.opening">
                <span [class]="spinnerStyles"></span>
              </span>
            }
          </button>
        </div>
      }
      @if (listing(); as listing) {
        <ul #list aria-label="Open rooms" [class]="styles.rooms" [style.--way]="way() ?? 0">
          @for (room of shown(); track room.id; let index = $index) {
            <li
              [class]="styles.room"
              [style]="places()[index]"
              [animate.leave]="styles.leavingRoom"
            >
              <a
                #roomLink
                appMenuSound
                role="link"
                tabindex="0"
                [routerLink]="joinable(room) ? ['/rooms', room.id] : null"
                [attr.aria-disabled]="!joinable(room) || null"
                [class]="
                  (joinable(room) ? styles.link : styles.closed) +
                  ' ' +
                  styles[arrivals().get(room.id)?.entrance ?? 'sweepingIn']
                "
                [style]="arrivals().get(room.id)?.style"
                [appFirstTapPicks]="!isWide() || pickedId() === room.id"
                (firstTap)="pointedId.set(room.id)"
                (pointermove)="point(room.id, $event, roomLink)"
                (pointerleave)="point(focusedId(), $event)"
                (focus)="focusedId.set(room.id); pointedId.set(room.id)"
                (blur)="focusedId.set(null); pointedId.set(null)"
              >
                <div [class]="styles.planet">
                  <app-room-planet
                    [room]="room"
                    [still]="pickedId() === room.id"
                    [landing]="arrivals().get(room.id)?.entrance === 'landing'"
                  />
                </div>
                <app-room-details [room]="room" [class]="styles.rowDetails" />
              </a>
            </li>
          }
        </ul>
        @if (listing.length === 0) {
          <div [class]="styles.message">
            <p [class]="styles.count">No open rooms</p>
            <p>
              @if (device.canPlay()) {
                Open one, or join a private one by its code.
              } @else {
                You can join a private one by its code.
              }
            </p>
          </div>
        }
        @if (pages() > 1) {
          <app-room-pages
            [page]="page()"
            [pages]="pages()"
            [style.--after]="way() ? null : '700ms'"
            (turned)="turn($event)"
          />
        }
      } @else if (failed()) {
        <p role="alert" [class]="styles.message">
          <span>
            The rooms didn't load ·
            <app-try-again [pending]="asking.isLoading()" (retry)="asking.reload()" />
          </span>
        </p>
      } @else {
        <p role="status" [class]="styles.message + ' ' + styles.looking">Looking for rooms…</p>
      }
      <app-key-hints
        [class]="styles.goesFirst"
        [picks]="shown().length ? 'room' : undefined"
        arrows="all"
        [enter]="canEnter() ? 'join' : null"
      >
        <app-back-link [path]="multiplayer" />
      </app-key-hints>
    </main>
  `,
})
export class RoomListingPage {
  private readonly rooms = inject(RoomsStore);
  private readonly auth = inject(AuthStore);
  private readonly router = inject(Router);
  private readonly backKey = inject(BackKey);
  private readonly injector = inject(Injector);
  private readonly flight = inject(RoomFlight);
  private readonly galaxy = inject(Galaxy);
  private readonly links = viewChildren<ElementRef<HTMLAnchorElement>>('roomLink');
  private readonly list = viewChild<ElementRef<HTMLElement>>('list');
  protected readonly device = inject(PlayDevice);

  protected readonly asking = resource({ loader: () => this.rooms.watch() });
  protected readonly failed = computed(() => this.asking.value() === false);
  protected readonly listing = this.rooms.listing;
  protected readonly joinable = roomJoinable;
  protected readonly pointedId = signal<string | null>(null);
  protected readonly focusedId = signal<string | null>(null);
  protected readonly pickedId = computed(() =>
    this.galaxy.settled() ? this.pointedId() : this.focusedId(),
  );
  private readonly turnedTo = signal(0);
  private readonly leftRoom = roomIdIn(previousPage()?.toString() ?? '');
  protected readonly way = linkedSignal<readonly RoomSummary[] | null, Way | 0 | null>({
    source: this.listing,
    computation: (_listing, before) => {
      const theyArrive = !before?.source || !untracked(this.galaxy.arrived);
      return theyArrive && !this.leftRoom ? null : 0;
    },
  });
  protected readonly creating = signal(false);
  private readonly openButton = viewChild<ElementRef<HTMLElement>>('openButton');
  private opensItsOwn = false;
  protected readonly isWide = mediaMatches(WIDE_SCREEN);
  private readonly isSmallWindow = mediaMatches(SMALL_WINDOW);
  private readonly perPage = computed(() =>
    this.isSmallWindow() ? ROOMS_PER_SMALL_PAGE : ROOMS_PER_PAGE,
  );

  protected readonly pages = computed(() =>
    Math.max(1, Math.ceil((this.listing()?.length ?? 0) / this.perPage())),
  );
  protected readonly page = computed(() => Math.min(this.turnedTo(), this.pages() - 1));
  protected readonly shown = computed<readonly RoomSummary[]>(() => {
    const rooms = this.listing() ?? [];
    if (this.pages() === 1) return rooms;
    const joinableFirst = [
      ...rooms.filter(roomJoinable),
      ...rooms.filter((room) => !roomJoinable(room)),
    ];
    const from = this.page() * this.perPage();
    return joinableFirst.slice(from, from + this.perPage());
  });
  private readonly shownCount = computed(() => this.shown().length);
  private readonly resting = computed(() => placesFor(this.shownCount()));
  private readonly pickedAt = computed(() =>
    this.shown().findIndex(({ id }) => id === this.pickedId()),
  );
  protected readonly places = computed(() => {
    const resting = this.resting();
    return placesAround(resting, this.pickedAt()).map((place, index) =>
      shownAt(place, resting[index]!.radius, this.shown()[index]!),
    );
  });
  protected readonly arrivals = linkedSignal<readonly RoomSummary[], ReadonlyMap<string, Arrival>>({
    source: this.shown,
    computation: (shown, before) =>
      new Map(
        shown.map(
          ({ id }, index) => [id, before?.value.get(id) ?? this.arrivalOf(index, id)] as const,
        ),
      ),
  });
  protected readonly picked = computed(() => this.shown().find(({ id }) => id === this.pickedId()));
  protected readonly canEnter = computed(() => {
    const picked = this.picked();
    return picked !== undefined && roomJoinable(picked);
  });
  protected readonly count = computed(() => {
    const rooms = this.listing() ?? [];
    const open = rooms.filter(roomJoinable).length;
    return `${rooms.length} ${rooms.length === 1 ? 'room' : 'rooms'} · ${open} to join`;
  });

  protected readonly code = new FormControl('', {
    nonNullable: true,
    validators: rule<string>(
      (value) => /^[A-Za-z0-9]{6}$/.test(value.trim()),
      'Needs 6 characters.',
    ),
  });

  protected readonly multiplayer = MULTIPLAYER;
  protected readonly color = PLANET_COLORS.rooms;
  protected readonly spinnerStyles = spinner();
  protected readonly styles = {
    ...GALAXY_PAGE_STYLES,
    flyingBack: cx('flying-back', css(LEAVING, { animation: 'fadeOutLast' })),
    goesFirst: css(GOES_FIRST),
    side: css(GOES_FIRST, {
      display: 'flex',
      flexDir: 'column',
      stageGap: { base: 24, _wide: 22 },
      stagePt: { base: 190, _wide: 0 },
      stagePb: { base: 20, _wide: 0 },
      pos: { _wide: 'absolute' },
      end: { _wide: 'contentEnd' },
      insetBlockStart: { _wide: 'pickedCardTop' },
      stageW: { _wide: 380 },
      animationStyle: 'glideIn',
      after: 400,
    }),
    blocked: css({ stagePb: { _wide: 12 } }),
    openPlace: css(GOES_FIRST, { alignSelf: 'center' }),
    open: css(CORNER_BUTTON, { textStyle: 'galaxy.section' }),
    opening: css({ pos: 'absolute', insetBlockEnd: '12' }),
    code: css(PAPER),
    codeEntry: css({ gridColumn: '1 / -1', display: 'flex', gap: '12' }),
    codeInput: css({ flex: '1', minW: '0', textTransform: 'uppercase' }),
    picked: css({ display: { base: 'none', _wide: 'block' }, stagePt: 20 }),
    count: css({ textStyle: 'galaxy.section' }),
    hint: css({ textStyle: 'galaxy.lead', layerStyle: 'muted' }),
    rooms: css({
      display: { base: 'flex', _wide: 'contents' },
      flexDir: 'column',
      gap: '20',
      animation: 'untouchable {durations.pick} linear',
    }),
    room: css({
      pos: { _wide: 'absolute' },
      start: { _wide: '0' },
      insetBlockStart: { _wide: '0' },
      translate: { _wide: 'var(--place)' },
      w: { _wide: '[var(--size)]' },
      h: { _wide: '[var(--size)]' },
      scale: { _wide: 'var(--grown)' },
      transitionProperty: { _wide: 'translate, scale, width, height' },
      transitionDuration: { _wide: 'pick' },
      transitionTimingFunction: { _wide: 'glide' },
    }),
    leavingRoom: css({
      display: { base: 'none', _wide: 'block' },
      animationStyle: { _wide: 'sweepOut' },
      pointerEvents: 'none',
    }),
    link: css(link),
    closed: css(link, { cursor: 'not-allowed' }),
    flyingOut: css({
      '--unfolds': 'calc(var(--after) + {durations.flight} * 0.6)',
      animationStyle: { base: 'pop', _wide: 'flyOut' },
    }),
    sweepingIn: css({ animationStyle: { base: 'pop', _wide: 'sweepIn' } }),
    landing: css({
      '--unfolds': '{durations.pick}',
      animationStyle: { base: 'pop', _wide: 'appear' },
    }),
    planet: css({ stageW: { base: 104 }, w: { _wide: 'full' }, flexShrink: '0' }),
    rowDetails: css({ srOnly: { _wide: true }, flex: '1' }),
    message: css(GOES_FIRST, {
      display: 'flex',
      flexDir: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '8',
      textAlign: 'center',
      textStyle: 'galaxy.intro',
      pos: { _wide: 'absolute' },
      stageX: { _wide: 300 },
      stageY: { _wide: 400 },
      stageW: { _wide: 500 },
      stageH: { _wide: 140 },
      animationStyle: 'rise',
      after: 460,
    }),
    looking: css({ after: 1200 }),
  };

  constructor() {
    effect(() => this.letGoOfLeavingRoom());
    this.galaxy.showWhileOpen('rooms');
    this.galaxy.pickedPlace.set('rooms');
    const page = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    inject(DestroyRef).onDestroy(() => {
      page.inert = true;
      this.zoomInto(page);
      if (this.fliesBack()) holdMidway(page);
      this.rooms.unwatch();
    });
  }

  protected onKey(event: KeyboardEvent): void {
    if (this.backKey.handle(event, MULTIPLAYER)) return;
    if (dialogOpen() || isTextField(event.target)) return;
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    const links = this.links().map(({ nativeElement }) => nativeElement);
    if (event.key === 'Enter' && event.target === document.body && !event.repeat) {
      links[this.pickedAt()]?.click();
      return;
    }
    if (!isArrow(event.key) || links.length === 0) return;
    const places = this.isWide() ? this.resting() : links.map((_room, y) => ({ x: 0, y }));
    const next = nextToward(event.key, places, this.pickedAt());
    event.preventDefault();
    const way = PAGE_TURNS[event.key];
    if (way && next === this.pickedAt() && this.hasPage(this.page() + way)) {
      this.turn(way);
      return;
    }
    links[next]?.focus();
    this.pointedId.set(this.shown()[next]?.id ?? null);
  }

  protected point(id: string | null, { pointerType }: PointerEvent, planet?: HTMLElement): void {
    if (pointerType === 'touch') return;
    this.pointedId.set(id);
    if (this.focusedId() !== null) planet?.focus({ preventScroll: true });
  }

  protected turn(way: Way): void {
    this.way.set(way);
    this.turnedTo.set(this.page() + way);
    afterNextRender(() => this.list()?.nativeElement.scrollIntoView(), {
      injector: this.injector,
    });
  }

  private letGoOfLeavingRoom(): void {
    const focused = this.focusedId();
    if (focused === null || this.shown().some(({ id }) => id === focused)) return;
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  }

  private hasPage(page: number): boolean {
    return page >= 0 && page < this.pages();
  }

  private arrivalOf(index: number, id: string): Arrival {
    const way = this.way();
    const across = acrossTheField(this.resting()[index]!.x);
    if (way) return sweepingIn(way, 280 + (0.5 + way * (across - 0.5)) * 200);
    if (way === null && this.isWide())
      return { entrance: 'flyingOut', style: { '--after': `${index * 12}ms` } };
    if (this.leftRoom === id)
      return this.flight.landsInOrbit ? { entrance: 'landing', style: {} } : sweepingIn(0, 400);
    return sweepingIn(0, (this.leftRoom ? 60 : 400) + Math.min(index, 12) * 40);
  }

  private fliesBack(): boolean {
    return this.isWide() && this.router.url === MULTIPLAYER;
  }

  private zoomInto(page: HTMLElement): void {
    const roomId = roomIdIn(this.router.url);
    if (!roomId || !this.isWide()) return;
    const at = performance.now();
    const openButton = this.openButton()?.nativeElement;
    if (this.opensItsOwn && openButton) {
      growAround(page, openButton);
      const button = { planet: CORNER, moons: new Map() };
      this.flight.leaveFor(roomId, { at, ...button }, button);
      return;
    }
    const index = this.shown().findIndex(({ id }) => id === roomId);
    const element = this.links()[index]?.nativeElement;
    if (!element) return;
    const room = this.shown()[index]!;
    growAround(page, element);
    const seen = placesOf(room, element);
    element.animate({ opacity: 0 }, { duration: 200, fill: 'forwards' });
    turnToWhereItLands(element);
    const { x, y, radius } = this.resting()[index]!;
    const home = movedTo({ x, y, size: 2 * radius }, onStage(element), placesOf(room, element));
    this.flight.leaveFor(roomId, { at, ...seen }, home);
  }

  protected leaving(): string {
    if (this.router.url.startsWith(ROOM)) return this.styles.flyingPast;
    return this.fliesBack() ? this.styles.flyingBack : this.styles.fadingOut;
  }

  protected async create(): Promise<void> {
    this.creating.set(true);
    const created = await this.rooms.create(defaultRoomSettings(this.auth.user()?.username ?? ''));
    this.creating.set(false);
    const room = this.rooms.room();
    if (!created || !room) return;
    this.opensItsOwn = true;
    await this.open(room.id);
  }

  protected joinByCode(): void {
    if (checkForm(this.code)) void this.open(this.code.value.trim().toUpperCase());
  }

  private open(roomId: string): Promise<boolean> {
    return this.router.navigate(['/rooms', roomId]);
  }
}

function sweepingIn(way: Way | 0, after: Ms): Arrival {
  return { entrance: 'sweepingIn', style: { '--way': `${way}`, '--after': `${after}ms` } };
}

function roomIdIn(url: string): string | null {
  return url.startsWith(ROOM) ? url.slice(ROOM.length).toUpperCase() : null;
}

function growAround(page: HTMLElement, element: HTMLElement): void {
  const { x, y } = onScreen(element);
  page.style.transformOrigin = `${x}px ${y}px`;
}

function placesOf(room: RoomSummary, element: HTMLElement): RoomPlaces {
  const { x, y, size } = onStage(element);
  const moons = element.querySelectorAll('app-room-planet app-player-moon');
  return {
    planet: { x, y, size: size * lookOf(room).planetShare },
    moons: new Map(
      room.players.flatMap(({ username }, index) => {
        const moon = moons[index];
        return moon ? [[username, onStage(moon)] as const] : [];
      }),
    ),
  };
}

function movedTo(to: Spot, from: Spot, { planet, moons }: RoomPlaces): RoomPlaces {
  const grows = to.size / from.size;
  const moved = ({ x, y, size }: Spot): Spot => ({
    x: to.x + (x - from.x) * grows,
    y: to.y + (y - from.y) * grows,
    size: size * grows,
  });
  return {
    planet: moved(planet),
    moons: new Map([...moons].map(([username, moon]) => [username, moved(moon)])),
  };
}

function turnToWhereItLands(element: HTMLElement): void {
  for (const animation of element.getAnimations({ subtree: true }))
    if (isEndless(animation)) animation.currentTime = PICK_MS;
}
