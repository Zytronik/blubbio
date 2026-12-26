import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { defaultRoomSettings } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { listItem, spinner } from 'styled-system/recipes';
import { AuthStore } from '../../core/auth/auth.store';
import { FormButton } from '../../ui/form-button/form-button';
import { FieldControl, FormField } from '../../ui/form-field/form-field';
import { checkForm, required, rule } from '../../core/forms/validators';
import { Screen } from '../../ui/screen/screen';
import { PlayBlocked } from '../../ui/play-blocked/play-blocked';
import { PlayDevice } from '../../core/game/play-device';
import { PlayerName } from '../../features/player-name/player-name';
import { RoomsStore } from '../../core/rooms/rooms.store';

@Component({
  selector: 'app-room-listing-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    Screen,
    FormButton,
    FormField,
    FieldControl,
    PlayBlocked,
    PlayerName,
  ],
  template: `
    <app-screen title="Rooms" mode="rooms" back="/multi">
      <div [class]="styles.actions">
        @if (device.blocker(); as blocker) {
          <app-play-blocked [blocker]="blocker" />
        } @else {
          <button type="button" appButton [pending]="creating()" (click)="create()">
            Create room
          </button>
        }
        <form [class]="styles.code" (submit)="$event.preventDefault(); joinByCode()">
          <app-form-field label="Room code">
            <input
              appFieldControl
              [formControl]="code"
              autocomplete="off"
              spellcheck="false"
              maxlength="6"
              [class]="styles.codeInput"
            />
          </app-form-field>
          <button type="submit" appButton tone="secondary">Join</button>
        </form>
      </div>

      @let listing = rooms.listing();
      @if (listing === null) {
        <span [class]="loading" role="status" aria-label="Loading rooms"></span>
      } @else {
        <ul [class]="styles.list" aria-label="Open rooms">
          @for (room of listing; track room.id) {
            <li [class]="styles.room">
              <div [class]="styles.text">
                <span [class]="styles.name">{{ room.name }}</span>
                <span [class]="styles.meta">
                  <app-player-name [username]="room.hostName" /> · {{ room.players }}/{{
                    room.maxPlayers
                  }}
                  players
                  @if (room.status === 'playing') {
                    · Playing
                  }
                </span>
              </div>
              <button
                type="button"
                appButton
                tone="secondary"
                size="sm"
                [disabled]="room.status === 'playing' || room.players >= room.maxPlayers"
                (click)="open(room.id)"
              >
                Join
              </button>
            </li>
          } @empty {
            <li [class]="styles.empty">
              @if (device.canPlay()) {
                No open rooms. Create one, or join a private one by its code.
              } @else {
                No open rooms. You can join a private one by its code.
              }
            </li>
          }
        </ul>
      }
    </app-screen>
  `,
})
export class RoomListingPage {
  protected readonly rooms = inject(RoomsStore);
  protected readonly device = inject(PlayDevice);
  private readonly auth = inject(AuthStore);
  private readonly router = inject(Router);

  protected readonly creating = signal(false);
  protected readonly code = new FormControl('', {
    nonNullable: true,
    validators: [
      required('Enter the code from the invite link.'),
      rule<string>(
        (value) => /^[A-Za-z0-9]{6}$/.test(value.trim()),
        'Room codes have 6 characters.',
      ),
    ],
  });
  protected readonly loading = spinner();
  protected readonly styles = {
    actions: css({
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'flex-end',
      justifyContent: 'space-between',
      gap: 'stack',
    }),
    code: css({ display: 'flex', alignItems: 'flex-end', gap: 'field' }),
    codeInput: css({ textTransform: 'uppercase' }),
    list: css({ display: 'flex', flexDir: 'column', gap: 'field' }),
    room: listItem(),
    text: css({ display: 'flex', flexDir: 'column', minW: '0' }),
    name: css({ textStyle: 'body.default', fontWeight: 'bold' }),
    meta: css({ textStyle: 'body.small', layerStyle: 'muted' }),
    empty: css({ textStyle: 'body.default', layerStyle: 'muted' }),
  };

  constructor() {
    void this.rooms.watch();
    inject(DestroyRef).onDestroy(() => this.rooms.unwatch());
  }

  protected async create(): Promise<void> {
    this.creating.set(true);
    const created = await this.rooms.create(defaultRoomSettings(this.auth.user()?.username ?? ''));
    this.creating.set(false);
    const room = this.rooms.room();
    if (created && room) await this.router.navigate(['/rooms', room.id]);
  }

  protected joinByCode(): void {
    if (checkForm(this.code)) void this.open(this.code.value.trim().toUpperCase());
  }

  protected open(roomId: string): Promise<boolean> {
    return this.router.navigate(['/rooms', roomId]);
  }
}
