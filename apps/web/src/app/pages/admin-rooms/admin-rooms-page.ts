import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { css } from 'styled-system/css';
import { spinner } from 'styled-system/recipes';
import { FormButton } from '../../components/form-button/form-button';
import { PlayerName } from '../../components/player-name/player-name';
import { Screen } from '../../components/screen/screen';
import { AdminApiService } from '../../core/admin/admin-api.service';
import { clock, formatSince, liveResource } from '../../core/admin/live';
import { errorMessage } from '../../core/api/error-message';
import { MenuSound } from '../../core/audio/menu-sound';

@Component({
  selector: 'app-admin-rooms-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Screen, PlayerName, FormButton, MenuSound],
  template: `
    <app-screen title="All rooms" mode="rooms" back="/admin">
      @if (rooms.status() === 'loading') {
        <span [class]="loading" role="status" aria-label="Loading the rooms"></span>
      } @else if (rooms.error(); as error) {
        <p [class]="styles.muted">Couldn't load the rooms. {{ message(error) }}</p>
      } @else {
        <ul [class]="styles.list" aria-label="All rooms">
          @for (room of rooms.value(); track room.id) {
            <li [class]="styles.room">
              <div [class]="styles.head">
                <span [class]="styles.name">{{ room.settings.name }}</span>
                <div [class]="styles.actions">
                  <span [class]="styles.muted">
                    {{ room.id }} · {{ room.settings.isPrivate ? 'Private' : 'Public' }}
                  </span>
                  <button
                    type="button"
                    appButton
                    tone="secondary"
                    size="sm"
                    appMenuSound
                    [disabled]="
                      room.status === 'playing' || room.players.length >= room.settings.maxPlayers
                    "
                    (click)="join(room.id)"
                  >
                    Join
                  </button>
                  @if (room.status === 'playing') {
                    <button
                      type="button"
                      appButton
                      tone="secondary"
                      size="sm"
                      appMenuSound
                      (click)="watch(room.id)"
                    >
                      Watch
                    </button>
                  }
                </div>
              </div>
              <span [class]="styles.muted">
                {{ room.players.length }}/{{ room.settings.maxPlayers }} players · open for
                {{ since(room.createdAt) }}
                @if (room.gameStartedAt; as started) {
                  · playing for {{ since(started) }}
                } @else {
                  · waiting
                }
                @if (room.kicked > 0) {
                  · {{ room.kicked }} kicked
                }
              </span>
              <ul [class]="styles.players" [attr.aria-label]="'Players in ' + room.settings.name">
                @for (player of room.players; track player.id) {
                  <li [class]="styles.player">
                    <app-player-name [username]="player.username" />
                    <span [class]="styles.muted">
                      @if (player.id === room.hostId) {
                        Host ·
                      }
                      {{ player.isGuest ? 'Guest' : 'Registered' }}
                      @if (!player.connected) {
                        · Reconnecting
                      }
                    </span>
                  </li>
                }
              </ul>
            </li>
          } @empty {
            <li [class]="styles.muted">No rooms right now.</li>
          }
        </ul>
      }
    </app-screen>
  `,
})
export class AdminRoomsPage {
  private readonly api = inject(AdminApiService);
  private readonly router = inject(Router);
  private readonly now = clock();
  protected readonly rooms = liveResource(() => this.api.rooms());
  protected readonly message = errorMessage;
  protected readonly loading = spinner();
  protected readonly styles = {
    list: css({ display: 'flex', flexDir: 'column', gap: 'field' }),
    room: css({
      display: 'flex',
      flexDir: 'column',
      gap: 'field',
      py: '12',
      px: '16',
      bg: 'bg.surface',
      rounded: 'md',
    }),
    head: css({
      display: 'flex',
      alignItems: 'baseline',
      justifyContent: 'space-between',
      gap: 'stack',
    }),
    name: css({ textStyle: 'body.default', fontWeight: 'bold' }),
    actions: css({ display: 'flex', alignItems: 'center', gap: 'stack' }),
    muted: css({ textStyle: 'body.small', layerStyle: 'muted' }),
    players: css({ display: 'flex', flexDir: 'column', gap: 'field' }),
    player: css({
      display: 'flex',
      alignItems: 'baseline',
      justifyContent: 'space-between',
      gap: 'stack',
    }),
  };

  // Like any player: full rooms and rooms in a game can't be joined.
  protected join(roomId: string): Promise<boolean> {
    return this.router.navigate(['/rooms', roomId]);
  }

  protected watch(roomId: string): Promise<boolean> {
    return this.router.navigate(['/admin/rooms', roomId]);
  }

  protected since(iso: string): string {
    return formatSince(iso, this.now());
  }
}
