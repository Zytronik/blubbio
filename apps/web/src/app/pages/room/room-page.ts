import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  input,
  signal,
  type OnInit,
  type Signal,
} from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  ROOM_LIMITS,
  canManageRoom,
  canStartGame,
  roomSettingsError,
  seatedPlayers,
  type Room,
  type LobbyMode,
  type RoomGame as Game,
  type RoomSettings,
  type SessionUser,
} from '@blubbio/shared';
import { css } from 'styled-system/css';
import { spinner } from 'styled-system/recipes';
import { FormButton } from '../../ui/form-button/form-button';
import { FieldControl, FormField } from '../../ui/form-field/form-field';
import { PlayBlocked } from '../../ui/play-blocked/play-blocked';
import { PlayerName } from '../../features/player-name/player-name';
import { ReconnectNotice } from '../../ui/reconnect-notice/reconnect-notice';
import { Screen } from '../../ui/screen/screen';
import { SliderField } from '../../features/slider-field/slider-field';
import { VersusView } from '../../features/versus-view/versus-view';
import { AuthStore } from '../../core/auth/auth.store';
import { PlayDevice } from '../../core/game/play-device';
import { ruleWithMessage } from '../../core/forms/validators';
import { GAME_NOT_LOADED, GameLoader } from '../../core/game/game-loader';
import { MatchService } from '../../core/rooms/match.service';
import { GET_READY_FAILED, RoomsStore } from '../../core/rooms/rooms.store';
import { awayOpponent } from '../../core/rooms/away-opponent';
import { scoreLine, seriesScore } from '../../core/rooms/series-score';
import { copyLink } from '../../core/toasts/copy-link';
import { askForSystemNotifications } from '../../core/toasts/away-alert';
import { ToastStore } from '../../core/toasts/toast.store';
import { CheckboxField } from '../../ui/checkbox-field/checkbox-field';
import { type RoomChange, RoomGame } from './features/room-game/room-game';
import { PlayerRow } from './ui/player-row/player-row';
import { flag, keyed, whilePending } from '../../core/pending/pending';

@Component({
  selector: 'app-room-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    Screen,
    FormButton,
    FormField,
    FieldControl,
    CheckboxField,
    PlayBlocked,
    PlayerRow,
    PlayerName,
    SliderField,
    ReconnectNotice,
    VersusView,
    RoomGame,
  ],
  template: `
    @if (rooms.room(); as room) {
      @if (matches.session(); as session) {
        <app-versus-view
          [session]="session"
          [end]="matches.end()"
          [usernames]="matches.usernames()"
          [canEnd]="canManage()"
          [score]="score()"
          [mode]="room.game.mode"
          [rounds]="matches.rounds()"
          (left)="leave()"
          (ended)="rooms.end()"
          (closed)="matches.close()"
        />
        @if (away(); as gone) {
          <app-reconnect-notice [away]="gone" />
        }
      } @else if (room.status === 'playing') {
        <span [class]="loading" role="status" aria-label="Joining the game"></span>
      } @else {
        <app-screen [title]="room.settings.name" mode="rooms">
          <div [class]="styles.invite">
            <span [class]="styles.muted">
              Code <span [class]="styles.code">{{ room.id }}</span>
              @if (room.settings.isPrivate) {
                · private
              }
            </span>
            <button type="button" appButton tone="ghost" size="sm" (click)="copyInvite(room.id)">
              Copy invite link
            </button>
          </div>

          @if (lastMatch(); as last) {
            <p [class]="styles.last" role="status">Last match: {{ last }}</p>
          }

          <section [class]="styles.section" aria-labelledby="room-players">
            <h2 id="room-players" [class]="styles.heading">
              Players {{ room.players.length }}/{{ room.settings.maxPlayers }}
            </h2>
            <p [class]="styles.muted">
              {{ seats }} play a match, everyone else watches. The host starts once both players are
              ready.
            </p>
            @if (device.blocker(); as blocker) {
              <app-play-blocked [blocker]="blocker" />
            }
            <ul [class]="styles.players">
              @for (player of room.players; track player.id) {
                <li>
                  <app-player-row
                    [host]="player.id === room.hostId"
                    [guest]="player.isGuest"
                    [you]="player.id === me()"
                    [connected]="player.connected"
                    [seat]="player.playing ? (player.ready ? 'ready' : 'playing') : 'watching'"
                  >
                    <app-player-name name [username]="player.username" />
                    @if (player.id === me()) {
                      @if (player.playing) {
                        @if (device.canPlay()) {
                          <button
                            type="button"
                            appButton
                            [tone]="player.ready ? 'secondary' : 'primary'"
                            size="sm"
                            [pending]="gettingReady()"
                            (click)="ready(!player.ready)"
                          >
                            {{ player.ready ? 'Not ready' : 'Ready' }}
                          </button>
                        }
                        <button
                          type="button"
                          appButton
                          tone="ghost"
                          size="sm"
                          (click)="rooms.play(false)"
                        >
                          Watch instead
                        </button>
                      } @else if (device.canPlay()) {
                        <button
                          type="button"
                          appButton
                          tone="secondary"
                          size="sm"
                          [disabled]="seatsTaken() >= seats"
                          (click)="rooms.play(true)"
                        >
                          Play
                        </button>
                      }
                    }
                    @if (canManage() && player.id !== me()) {
                      @if (player.id !== room.hostId) {
                        <button
                          type="button"
                          appButton
                          tone="ghost"
                          size="sm"
                          (click)="rooms.makeHost(player.id)"
                        >
                          Make host
                        </button>
                      }
                      <button
                        type="button"
                        appButton
                        tone="secondary"
                        size="sm"
                        (click)="rooms.kick(player.id)"
                      >
                        Kick
                      </button>
                    }
                  </app-player-row>
                </li>
              }
            </ul>
          </section>

          <section [class]="styles.section" aria-labelledby="room-settings">
            <h2 id="room-settings" [class]="styles.heading">Settings</h2>
            @if (!canManage()) {
              <p [class]="styles.muted">Only the host can change these.</p>
            }
            <form [class]="styles.name" (submit)="$event.preventDefault(); saveName()">
              <app-form-field label="Room name" [pending]="changing() === 'name'">
                <input
                  appFieldControl
                  [formControl]="name"
                  [maxlength]="limits.name.max"
                  autocomplete="off"
                  (change)="saveName()"
                />
              </app-form-field>
            </form>
            <app-slider-field
              label="First to"
              hint="Round wins that take the match."
              [min]="limits.firstTo.min"
              [max]="limits.firstTo.max"
              [defaultValue]="limits.firstTo.min"
              [disabled]="!canManage()"
              [pending]="changing() === 'firstTo'"
              [value]="room.settings.firstTo"
              (committed)="update('firstTo', $event)"
            />
            <app-slider-field
              label="Room size"
              hint="Everyone in the room, players and those who watch."
              [min]="limits.players.min"
              [max]="limits.players.max"
              [defaultValue]="limits.players.max"
              [disabled]="!canManage()"
              [pending]="changing() === 'maxPlayers'"
              [value]="room.settings.maxPlayers"
              (committed)="update('maxPlayers', $event)"
            />
            <app-checkbox-field
              label="Private room"
              hint="Not listed: players join with the invite link or the code."
              [checked]="room.settings.isPrivate"
              [disabled]="!canManage()"
              [pending]="changing() === 'isPrivate'"
              (checkedChange)="update('isPrivate', $event)"
            />
            <app-room-game
              [game]="room.game"
              [canManage]="canManage()"
              [changing]="changing()"
              (modeChanged)="changeMode($event)"
              (saved)="saveGame($event)"
            />
          </section>

          <div [class]="styles.actions">
            @if (canManage()) {
              <button
                type="button"
                appButton
                [disabled]="!canStart()"
                [pending]="starting()"
                (click)="start()"
              >
                Start game
              </button>
              @if (!canStart()) {
                <span [class]="styles.muted">Waiting for {{ seats }} ready players.</span>
              }
            } @else {
              <span [class]="styles.muted">Waiting for the host to start.</span>
            }
            <button type="button" appButton tone="ghost" sound="back" (click)="leave()">
              Leave room
            </button>
          </div>
        </app-screen>
      }
    } @else {
      <span [class]="loading" role="status" aria-label="Joining the room"></span>
    }
  `,
})
export class RoomPage implements OnInit {
  readonly roomId = input.required<string>();

  protected readonly rooms = inject(RoomsStore);
  protected readonly device = inject(PlayDevice);
  protected readonly matches = inject(MatchService);
  private readonly auth = inject(AuthStore);
  private readonly loader = inject(GameLoader);
  private readonly toasts = inject(ToastStore);
  private readonly router = inject(Router);

  protected readonly me = computed(() => this.auth.user()?.id ?? '');
  protected readonly canManage = this.allowed(canManageRoom);
  protected readonly canStart = this.allowed(canStartGame);
  protected readonly seats = ROOM_LIMITS.seats;
  protected readonly seatsTaken = computed(() => {
    const room = this.rooms.room();
    return room ? seatedPlayers(room).length : 0;
  });
  protected readonly score = computed(() => seriesScore(this.rooms.room()));
  protected readonly away = awayOpponent(this.rooms.room);
  protected readonly lastMatch = computed(() => {
    const room = this.rooms.room();
    if (room?.status !== 'waiting' || !room.series) return null;
    const { playerIds, wins } = room.series;
    const nameOf = (id: string): string =>
      room.players.find((player) => player.id === id)?.username ?? 'a player who left';
    return scoreLine(playerIds.map((id, seat) => `${nameOf(id)} ${wins[seat] ?? 0}`));
  });
  protected readonly starting = signal(false);
  protected readonly changing = signal<RoomChange | null>(null);
  private readonly joined = signal(false);
  protected readonly gettingReady = signal(false);

  protected readonly limits = ROOM_LIMITS;
  protected readonly name = new FormControl('', {
    nonNullable: true,
    validators: ruleWithMessage<string>((name) => {
      const room = this.rooms.room();
      return room ? roomSettingsError({ ...room.settings, name }) : null;
    }),
  });
  protected readonly loading = spinner();
  protected readonly styles = {
    invite: css({ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'stack' }),
    code: css({ textStyle: 'body.label', color: 'fg.default' }),
    last: css({ textStyle: 'body.label' }),
    muted: css({ textStyle: 'body.default', layerStyle: 'muted' }),
    section: css({ display: 'flex', flexDir: 'column', gap: 'stack' }),
    heading: css({ textStyle: 'heading.sub' }),
    players: css({ display: 'flex', flexDir: 'column', gap: 'field' }),
    name: css({ display: 'flex', flexDir: 'column' }),
    actions: css({ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'stack' }),
  };

  constructor() {
    this.loader.load().catch(() => undefined);
    effect(() => {
      const room = this.rooms.room();
      if (room === null) {
        if (this.joined()) void this.router.navigateByUrl('/multi/rooms');
        return;
      }
      if (!this.name.dirty) this.name.setValue(room.settings.name);
      if (this.canManage()) this.name.enable({ emitEvent: false });
      else this.name.disable({ emitEvent: false });
    });
    inject(DestroyRef).onDestroy(() => {
      if (this.rooms.room()?.id === this.roomId().toUpperCase()) this.rooms.leave();
    });
  }

  protected async ready(ready: boolean): Promise<void> {
    if (ready) {
      askForSystemNotifications();
      try {
        await whilePending(flag(this.gettingReady), () => this.loader.load());
      } catch {
        this.toasts.error({ title: GET_READY_FAILED, text: GAME_NOT_LOADED });
        return;
      }
    }
    await this.rooms.ready(ready);
  }

  private allowed(rule: (room: Room, user: SessionUser) => boolean): Signal<boolean> {
    return computed(() => {
      const room = this.rooms.room();
      const user = this.auth.user();
      return room !== null && user !== null && rule(room, user);
    });
  }

  ngOnInit(): void {
    void this.enter();
  }

  private async enter(): Promise<void> {
    if (await this.rooms.join(this.roomId())) this.joined.set(true);
    else await this.router.navigateByUrl('/multi/rooms');
  }

  protected async update<K extends keyof RoomSettings>(
    key: K,
    value: RoomSettings[K],
  ): Promise<void> {
    const room = this.rooms.room();
    if (!room) return;
    await this.whileChanging(key, () =>
      this.rooms.updateSettings({ ...room.settings, [key]: value }),
    );
  }

  protected changeMode(mode: LobbyMode): Promise<boolean> {
    return this.whileChanging(mode, () => this.rooms.changeMode(mode));
  }

  protected saveGame(game: Game): Promise<boolean> {
    return this.whileChanging('game', () => this.rooms.updateGame(game));
  }

  private async whileChanging(
    change: RoomChange,
    request: () => Promise<boolean>,
  ): Promise<boolean> {
    return whilePending(keyed(this.changing, change), request);
  }

  protected async saveName(): Promise<void> {
    const room = this.rooms.room();
    const name = this.name.value.trim();
    this.name.markAsTouched();
    if (!room || this.name.invalid || name === room.settings.name) return;
    if (
      await this.whileChanging('name', () => this.rooms.updateSettings({ ...room.settings, name }))
    ) {
      this.name.markAsPristine();
    } else this.name.setValue(room.settings.name);
  }

  protected async start(): Promise<void> {
    this.starting.set(true);
    await this.rooms.start();
    this.starting.set(false);
  }

  protected leave(): void {
    this.rooms.leave();
    void this.router.navigateByUrl('/multi/rooms');
  }

  protected copyInvite(roomId: string): Promise<boolean> {
    return copyLink(
      this.toasts,
      `${location.origin}/rooms/${roomId}`,
      'Send it to who should join.',
      `The code is ${roomId}.`,
    );
  }
}
