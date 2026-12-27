import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  type ElementRef,
  Injector,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  signal,
  untracked,
  viewChild,
  viewChildren,
} from '@angular/core';
import { ROOM_LIMITS, type Room, type RoomPlayer, seatedPlayers } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { AuthStore } from '../../../../core/auth/auth.store';
import { Galaxy, type Spot, onScreen } from '../../../../core/galaxy/galaxy';
import {
  GALAXY_PAGE_STYLES,
  GOES_FIRST,
  PAPER_CARD,
  PLANET_COLORS,
} from '../../../../core/galaxy/galaxy-page';
import { RoomFlight } from '../../../../core/galaxy/room-flight';
import { PLANET_OF } from '../../../../core/galaxy/sky-map';
import { lobbyModeName } from '../../../../core/game/mode-names';
import { glide } from '../../../../core/motion/glide';
import { BackKey, dialogOpen, isTextField } from '../../../../core/navigation/back-key';
import { RoomsStore } from '../../../../core/rooms/rooms.store';
import { scoreLine } from '../../../../core/rooms/series-score';
import type { PerformanceTime } from '../../../../core/time/performance-time';
import { BackLink } from '../../../../features/back-link/back-link';
import { Dialog } from '../../../../features/dialog/dialog';
import { KeyHints } from '../../../../ui/key-hints/key-hints';
import { PlayerOptions } from '../player-options/player-options';
import { RoomActions } from '../room-actions/room-actions';
import { RoomBackdrop } from '../room-backdrop/room-backdrop';
import { RoomGame } from '../room-game/room-game';
import { RoomSeat } from '../room-seat/room-seat';
import { RoomSettings } from '../room-settings/room-settings';
import { type AboutRoom, RoomTitle } from '../room-title/room-title';

const ROOMS = '/multi/rooms';
const ENTRANCE_MS = 1400;

const letter = css.raw({
  display: 'inline-block',
  animationStyle: 'clash',
  layerStyle: 'floating',
  after: 750,
});

@Component({
  selector: 'app-room-lobby',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    BackLink,
    Dialog,
    KeyHints,
    PlayerOptions,
    RoomActions,
    RoomBackdrop,
    RoomGame,
    RoomSeat,
    RoomSettings,
    RoomTitle,
  ],
  host: {
    'data-galaxy': '',
    '[class]': 'styles.page',
    '(document:keydown)': 'onKey($event)',
  },
  template: `
    <main [class]="styles.stage + ' ' + color()">
      @if (about(); as about) {
        <app-room-backdrop [planet]="planet()" />
        <app-room-title [about]="about" [room]="room()" />
        <div [class]="styles.columns">
          <div [class]="styles.body">
            <div [class]="styles.scene">
              @if (room(); as room) {
                <ul aria-label="Seats" [class]="styles.seats">
                  @for (player of seated(); track player?.id ?? 'open ' + $index) {
                    <li [class]="styles.seat" [style.--after]="$index * 90 + 420 + 'ms'">
                      <app-room-seat
                        [player]="player"
                        [moonsBefore]="moonsBefore()"
                        [mode]="room.game.mode"
                        [manageable]="canManage() && player !== null && player.id !== me()"
                        (managed)="managedId.set(player?.id ?? null)"
                      />
                    </li>
                  }
                </ul>
                <div [class]="styles.middle">
                  <div aria-hidden="true" [class]="styles.tilted">
                    <div [class]="styles.versus">
                      <span [class]="styles.v">V</span><span [class]="styles.s">S</span>
                    </div>
                  </div>
                  <span [class]="styles.firstTo">first to {{ room.settings.firstTo }}</span>
                  @if (lastMatch(); as last) {
                    <p role="status" [class]="styles.last">
                      <span [class]="styles.lastLabel"
                        >last <span [class]="styles.lastMatch">match</span></span
                      >
                      {{ last }}
                    </p>
                  }
                </div>
              }
            </div>
            @if (room(); as room) {
              <app-room-actions [room]="room" [canManage]="canManage()" />
              <div [class]="styles.around" [style.--after]="moonsBefore() ? '0ms' : null">
                @if (watchers().length) {
                  <h2 id="room-watchers" [class]="styles.watchingLabel">Watching</h2>
                  <ul #watching aria-labelledby="room-watchers" [class]="styles.watchers">
                    @for (player of watchers(); track player.id) {
                      <li [class]="styles.watcher">
                        <app-room-seat
                          [player]="player"
                          [moonsBefore]="moonsBefore()"
                          [mode]="room.game.mode"
                          [manageable]="canManage() && player.id !== me()"
                          (managed)="managedId.set(player.id)"
                        />
                      </li>
                    }
                  </ul>
                }
              </div>
            }
          </div>
          @if (room(); as room) {
            <div [class]="styles.side">
              <div data-paper [class]="styles.card">
                <app-room-settings
                  [room]="room"
                  [canManage]="canManage()"
                  (gameOpened)="editingGame.set(true)"
                />
              </div>
            </div>
          }
        </div>
        @if (room(); as room) {
          @if (editingGame()) {
            <app-dialog
              [wide]="true"
              [title]="modeName(room.game.mode) + ' settings'"
              (closed)="editingGame.set(false)"
            >
              <app-room-game [game]="room.game" (closed)="editingGame.set(false)" />
            </app-dialog>
          }
          @if (managed(); as player) {
            <app-dialog [title]="player.username" (closed)="managedId.set(null)">
              <app-player-options
                [player]="player"
                [host]="player.id === room.hostId"
                (closed)="managedId.set(null)"
              />
            </app-dialog>
          }
        }
      } @else {
        <p role="status" [class]="styles.joining">Joining the room…</p>
      }
      <app-key-hints [class]="styles.goesFirst" [enter]="null">
        <app-back-link [path]="roomsPath" label="Leave" />
      </app-key-hints>
    </main>
  `,
})
export class RoomLobby {
  readonly roomId = input.required<string>();
  readonly room = input.required<Room | null>();
  readonly canManage = input.required<boolean>();

  private readonly auth = inject(AuthStore);
  private readonly backKey = inject(BackKey);
  private readonly rooms = inject(RoomsStore);

  protected readonly roomsPath = ROOMS;
  protected readonly modeName = lobbyModeName;
  protected readonly about = computed((): AboutRoom | null => {
    const room = this.room();
    if (room) {
      const { name, maxPlayers } = room.settings;
      return { name, mode: room.game.mode, players: room.players.length, maxPlayers };
    }
    const listed = this.rooms.listing()?.find(({ id }) => id === this.roomId().toUpperCase());
    return listed ? { ...listed, players: listed.players.length } : null;
  });
  protected readonly planet = computed(() => PLANET_OF[this.about()?.mode ?? 'standard']);
  protected readonly color = computed(() =>
    this.about() ? PLANET_COLORS[this.planet()] : PLANET_COLORS.rooms,
  );

  protected readonly me = computed(() => this.auth.user()?.id ?? '');
  protected readonly seated = linkedSignal<Room | null, (RoomPlayer | null)[]>({
    source: this.room,
    computation: (room, last) => {
      const waiting = room ? seatedPlayers(room) : [];
      const take = (id: string | undefined): RoomPlayer | null => {
        const index = waiting.findIndex((player) => player.id === id);
        return index === -1 ? null : (waiting.splice(index, 1)[0] ?? null);
      };
      const kept = Array.from({ length: ROOM_LIMITS.seats }, (_, seat) =>
        take(last?.value[seat]?.id),
      );
      return kept.map((player) => player ?? waiting.shift() ?? null);
    },
  });
  private readonly arrangement = computed(() =>
    this.room()
      ?.players.map(({ id, playing }) => `${id} ${playing}`)
      .join(),
  );
  private readonly seats = viewChildren(RoomSeat);
  private readonly actions = viewChild(RoomActions);
  private readonly watching = viewChild<ElementRef<HTMLElement>>('watching');
  private readonly injector = inject(Injector);
  protected readonly moonsBefore = signal<ReadonlyMap<string, Spot> | null>(null);
  private shownSince: PerformanceTime | null = null;
  protected readonly watchers = computed(
    () => this.room()?.players.filter((player) => !player.playing) ?? [],
  );
  protected readonly managedId = linkedSignal<readonly RoomPlayer[], string | null>({
    source: () => (this.canManage() ? (this.room()?.players ?? []) : []),
    computation: (players, last) => players.find(({ id }) => id === last?.value)?.id ?? null,
  });
  protected readonly managed = computed(() =>
    this.room()?.players.find(({ id }) => id === this.managedId()),
  );
  protected readonly editingGame = linkedSignal<boolean, boolean>({
    source: this.canManage,
    computation: (canManage, last) => canManage && (last?.value ?? false),
  });

  protected readonly lastMatch = computed(() => {
    const series = this.room()?.series;
    if (!series) return null;
    const seats = this.seated().map((player) => series.playerIds.indexOf(player?.id ?? ''));
    return seats.includes(-1) ? null : scoreLine(seats.map((seat) => series.wins[seat] ?? 0));
  });

  protected readonly styles = {
    ...GALAXY_PAGE_STYLES,
    goesFirst: css(GOES_FIRST),
    columns: css({
      display: 'flex',
      flexDir: { base: 'column', _wide: 'row' },
      justifyContent: 'space-between',
      flex: '1',
      gap: { base: '32', _wide: '0' },
      paddingBlockEnd: { base: '16', _wide: '0' },
      stagePs: { _wide: 60 },
      stagePe: { _wide: 60 },
    }),
    body: css({
      pos: 'relative',
      display: 'flex',
      flexDir: 'column',
      stageGap: 36,
      stagePt: { _wide: 268 },
      paddingBlockEnd: { _wide: '32' },
      stageW: { _wide: 860 },
    }),
    scene: css({ pos: 'relative', stageW: { _wide: 770 } }),
    middle: css({
      pos: 'absolute',
      insetX: '0',
      insetBlockStart: '0',
      stageH: { base: 134, _wide: 290 },
      display: 'flex',
      flexDir: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      pointerEvents: 'none',
    }),
    tilted: css({ rotate: '-8deg' }),
    versus: css(GOES_FIRST, {
      textStyle: { base: 'galaxy.heading', _wide: 'galaxy.page' },
    }),
    v: css(letter, {
      '--way': '-1',
      '--float-to': '0 calc(var(--stage) * -6)',
      '--float-tilt': '-4deg',
      '--float-time': '3.4s',
    }),
    s: css(letter, {
      '--way': '1',
      '--float-to': '0 calc(var(--stage) * 6)',
      '--float-tilt': '5deg',
      '--float-time': '4.1s',
    }),
    firstTo: css(GOES_FIRST, {
      textStyle: { base: 'galaxy.detail', _wide: 'galaxy.label' },
      animationStyle: 'rise',
      after: 1150,
    }),
    last: css(GOES_FIRST, {
      textStyle: { base: 'galaxy.detail', _wide: 'galaxy.label' },
      textAlign: 'center',
      animationStyle: 'rise',
      after: 1250,
    }),
    lastLabel: css({ layerStyle: 'muted' }),
    lastMatch: css({ srOnly: { base: true, _wide: false } }),
    seats: css({
      pos: 'relative',
      display: 'flex',
      justifyContent: 'center',
      stageGap: { base: 82, _wide: 190 },
    }),
    seat: css({ minW: '0' }),
    around: css({
      display: 'grid',
      gridTemplateColumns: { base: '1fr', _wide: '1fr 1fr' },
      alignItems: 'baseline',
      stageColumnGap: { _wide: 100 },
      rowGap: '12',
      after: 620,
    }),
    watchingLabel: css(GOES_FIRST, {
      textStyle: 'galaxy.overline',
      layerStyle: 'muted',
      animationStyle: 'rise',
    }),
    watchers: css({
      display: 'grid',
      gridColumn: '1 / -1',
      gridTemplateColumns: 'subgrid',
      rowGap: '8',
    }),
    watcher: css({ minW: '0' }),
    side: css({
      stageW: { _wide: 380 },
      paddingBlockStart: { _wide: 'pickedCardTop' },
      stagePb: { _wide: 130 },
    }),
    card: css(PAPER_CARD, GOES_FIRST, {
      pos: { _wide: 'relative' },
      stageX: { _wide: 0 },
      insetBlockStart: { _wide: '0' },
      alignItems: 'stretch',
    }),
    joining: css({
      stagePt: { base: 300, _wide: 430 },
      textAlign: 'center',
      textStyle: 'galaxy.intro',
      animationStyle: 'rise',
      after: 700,
    }),
  };

  constructor() {
    effect(() => {
      if (!this.arrangement()) return;
      const now = performance.now();
      this.shownSince ??= now;
      if (now - this.shownSince < ENTRANCE_MS) return;
      untracked(() => this.slideOnceMoved());
    });
    inject(Galaxy).showWhileOpen('room');
    const flight = inject(RoomFlight);
    inject(DestroyRef).onDestroy(() => flight.landed());
  }

  private slideOnceMoved(): void {
    this.moonsBefore.set(new Map(this.seats().flatMap((seat) => seat.moonNow() ?? [])));
    const rows = [this.actions()?.buttons(), this.watching()].map((row) => row?.nativeElement);
    const before = rows.flatMap((row) =>
      [...(row?.children ?? [])].map((element) => ({ element, was: onScreen(element) })),
    );
    afterNextRender(
      () => {
        for (const { element, was } of before) {
          if (!element.isConnected) continue;
          const { x, y } = onScreen(element);
          glide(element, { translate: [`${was.x - x}px ${was.y - y}px`, '0 0'] });
        }
      },
      { injector: this.injector },
    );
  }

  protected onKey(event: KeyboardEvent): void {
    if (event.key === 'Escape' && isTextField(event.target) && !dialogOpen()) {
      if (event.target instanceof HTMLElement) event.target.blur();
      return;
    }
    this.backKey.handle(event, ROOMS);
  }
}
