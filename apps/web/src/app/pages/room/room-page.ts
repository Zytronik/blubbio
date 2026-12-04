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
} from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  ROOM_LIMITS,
  canManageRoom,
  canStartGame,
  roomSettingsError,
  type RoomSettings,
} from '@blubbio/shared';
import { css } from 'styled-system/css';
import { spinner } from 'styled-system/recipes';
import { MenuSound } from '../../core/audio/menu-sound';
import { AuthStore } from '../../core/auth/auth.store';
import { CheckboxField } from './checkbox-field/checkbox-field';
import { FormButton } from '../../components/form-button/form-button';
import { FieldControl, FormField } from '../../components/form-field/form-field';
import { SliderField } from '../../components/slider-field/slider-field';
import { ruleWithMessage } from '../../core/forms/validators';
import { PagePlaceholder } from '../../components/page-placeholder/page-placeholder';
import { Screen } from '../../components/screen/screen';
import { ToastStore } from '../../core/toasts/toast.store';
import { PlayerName } from '../../components/player-name/player-name';
import { RoomsStore } from '../../core/rooms/rooms.store';
import { PlayerRow } from './player-row/player-row';

@Component({
  selector: 'app-room-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    Screen,
    FormButton,
    FormField,
    FieldControl,
    SliderField,
    CheckboxField,
    PlayerRow,
    PlayerName,
    PagePlaceholder,
    MenuSound,
  ],
  template: `
    @if (rooms.room(); as room) {
      @if (room.status === 'playing') {
        <!-- Rooms get the game once multiplayer runs it; until then the host ends it for everyone. -->
        <app-page-placeholder title="Game" mode="rooms">
          @if (canManage()) {
            <button type="button" appButton (click)="rooms.end()">Finish</button>
          }
        </app-page-placeholder>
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

          <section [class]="styles.section" aria-labelledby="room-players">
            <h2 id="room-players" [class]="styles.heading">
              Players {{ room.players.length }}/{{ room.settings.maxPlayers }}
            </h2>
            <ul [class]="styles.players">
              @for (player of room.players; track player.id) {
                <li>
                  <app-player-row
                    [host]="player.id === room.hostId"
                    [guest]="player.isGuest"
                    [you]="player.id === me()"
                    [connected]="player.connected"
                  >
                    <app-player-name name [username]="player.username" />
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
            <form [class]="styles.name" (ngSubmit)="saveName()">
              <app-form-field label="Room name">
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
              label="Max players"
              unit=" players"
              [min]="limits.players.min"
              [max]="limits.players.max"
              [defaultValue]="limits.players.max"
              [value]="room.settings.maxPlayers"
              [disabled]="!canManage()"
              (committed)="update({ maxPlayers: $event })"
            />
            <app-checkbox-field
              label="Private room"
              hint="Not listed: players join with the invite link or the code."
              [checked]="room.settings.isPrivate"
              [disabled]="!canManage()"
              (checkedChange)="update({ isPrivate: $event })"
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
                <span [class]="styles.muted">Waiting for a second player.</span>
              }
            } @else {
              <span [class]="styles.muted">Waiting for the host to start.</span>
            }
            <button type="button" appButton tone="ghost" appMenuSound="back" (click)="leave()">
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
  private readonly auth = inject(AuthStore);
  private readonly toasts = inject(ToastStore);
  private readonly router = inject(Router);

  protected readonly me = computed(() => this.auth.user()?.id ?? '');
  // The host, or an admin in the room
  protected readonly canManage = computed(() => {
    const room = this.rooms.room();
    const user = this.auth.user();
    return room !== null && user !== null && canManageRoom(room, user);
  });
  protected readonly canStart = computed(() => {
    const room = this.rooms.room();
    const user = this.auth.user();
    return room !== null && user !== null && canStartGame(room, user);
  });
  protected readonly starting = signal(false);
  private readonly joined = signal(false);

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
    muted: css({ textStyle: 'body.default', layerStyle: 'muted' }),
    section: css({ display: 'flex', flexDir: 'column', gap: 'stack' }),
    heading: css({ textStyle: 'heading.sub' }),
    players: css({ display: 'flex', flexDir: 'column', gap: 'field' }),
    name: css({ display: 'flex', flexDir: 'column' }),
    actions: css({ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'stack' }),
  };

  constructor() {
    effect(() => {
      const room = this.rooms.room();
      // Out of the room after being in it: kicked, or it was left in another tab.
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

  async ngOnInit(): Promise<void> {
    if (await this.rooms.join(this.roomId())) this.joined.set(true);
    else await this.router.navigateByUrl('/multi/rooms');
  }

  protected async update(change: Partial<RoomSettings>): Promise<void> {
    const room = this.rooms.room();
    if (room) await this.rooms.updateSettings({ ...room.settings, ...change });
  }

  protected async saveName(): Promise<void> {
    const room = this.rooms.room();
    const name = this.name.value.trim();
    this.name.markAsTouched();
    if (!room || this.name.invalid || name === room.settings.name) return;
    if (await this.rooms.updateSettings({ ...room.settings, name })) this.name.markAsPristine();
    else this.name.setValue(room.settings.name);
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

  protected async copyInvite(roomId: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(`${location.origin}/rooms/${roomId}`);
      this.toasts.success('Invite link copied.');
    } catch {
      this.toasts.error(`Couldn't copy the link. The code is ${roomId}.`);
    }
  }
}
