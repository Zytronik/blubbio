import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { css } from 'styled-system/css';
import { spinner } from 'styled-system/recipes';
import { PlayerName } from '../../components/player-name/player-name';
import { Screen } from '../../components/screen/screen';
import { AdminApiService } from '../../core/admin/admin-api.service';
import { clock, formatSince, liveResource } from '../../core/admin/live';
import { errorMessage } from '../../core/api/error-message';

@Component({
  selector: 'app-admin-rooms-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Screen, PlayerName],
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
                <span [class]="styles.muted">
                  {{ room.id }} · {{ room.settings.isPrivate ? 'Private' : 'Public' }}
                </span>
              </div>
              <span [class]="styles.muted">
                {{ room.players.length }}/{{ room.settings.maxPlayers }} players · open for
                {{ since(room.createdAt) }}
                @if (room.gameStartedAt; as started) {
                  · playing for {{ since(started) }} (seed {{ room.seed }})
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
    muted: css({ textStyle: 'body.small', layerStyle: 'muted' }),
    players: css({ display: 'flex', flexDir: 'column', gap: 'field' }),
    player: css({
      display: 'flex',
      alignItems: 'baseline',
      justifyContent: 'space-between',
      gap: 'stack',
    }),
  };

  protected since(iso: string): string {
    return formatSince(iso, this.now());
  }
}
