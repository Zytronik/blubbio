import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { type AdminRoom, seatedPlayers } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { listItem, spinner } from 'styled-system/recipes';
import { PlayerName } from '../../features/player-name/player-name';
import { Screen } from '../../ui/screen/screen';
import { FormButton } from '../../ui/form-button/form-button';
import { AdminApiService } from '../../core/admin/admin-api.service';
import { formatSince, liveResource } from '../../core/api/live';
import { errorMessage } from '../../core/api/error-message';
import { MenuSound } from '../../core/audio/menu-sound';
import { scoreLine } from '../../core/rooms/series-score';
import { ticker } from '../../core/time/timers';

interface RankedMatch {
  id: string;
  usernames: string[];
  score: string;
  gameStartedAt: string | null;
}

function rankedMatch(room: AdminRoom): RankedMatch {
  const players = seatedPlayers(room);
  return {
    id: room.id,
    usernames: players.map(({ username }) => username),
    score: scoreLine(room.series?.wins ?? players.map(() => 0)),
    gameStartedAt: room.gameStartedAt,
  };
}

@Component({
  selector: 'app-admin-ranked-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Screen, PlayerName, RouterLink, MenuSound, FormButton],
  template: `
    <app-screen title="Running: Ranked" mode="ranked" back="/admin">
      @if (rooms.status() === 'loading') {
        <span [class]="loading" role="status" aria-label="Loading the matches"></span>
      } @else if (rooms.error(); as error) {
        <p [class]="styles.muted">Couldn't load the matches. {{ message(error) }}</p>
      } @else {
        <ul [class]="styles.list" aria-label="Running ranked matches">
          @for (match of matches(); track match.id) {
            <li [class]="styles.item">
              <div [class]="styles.text">
                <span [class]="styles.players">
                  @for (username of match.usernames; track username) {
                    <app-player-name [username]="username" [class]="styles.name" />
                    @if (!$last) {
                      <span [class]="styles.muted">vs</span>
                    }
                  }
                </span>
                <span [class]="styles.muted">{{ match.score }}</span>
              </div>
              <div [class]="styles.side">
                <span [class]="styles.time">
                  {{ match.gameStartedAt ? since(match.gameStartedAt) : 'Between rounds' }}
                </span>
                <a
                  appButton
                  size="sm"
                  appMenuSound
                  [routerLink]="['/admin/rooms', match.id]"
                  [attr.aria-label]="'Watch ' + match.usernames.join(' vs ')"
                  >Watch</a
                >
              </div>
            </li>
          } @empty {
            <li [class]="styles.muted">Nobody is playing ranked right now.</li>
          }
        </ul>
      }
    </app-screen>
  `,
})
export class AdminRankedPage {
  private readonly api = inject(AdminApiService);
  private readonly now = ticker(1000, Date.now);
  protected readonly rooms = liveResource(() => this.api.rooms());
  protected readonly matches = computed(() =>
    (this.rooms.value() ?? [])
      .filter((room) => room.ranked && room.status === 'playing')
      .map(rankedMatch),
  );
  protected readonly message = errorMessage;
  protected readonly loading = spinner();
  protected readonly styles = {
    list: css({ display: 'flex', flexDir: 'column', gap: 'field' }),
    item: listItem(),
    text: css({ display: 'flex', flexDir: 'column', minW: '0' }),
    players: css({ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', gap: 'field' }),
    name: css({ textStyle: 'body.label' }),
    muted: css({ textStyle: 'body.small', layerStyle: 'muted' }),
    side: css({ display: 'flex', alignItems: 'center', gap: 'stack' }),
    time: css({ textStyle: 'body.default', fontVariantNumeric: 'tabular-nums' }),
  };

  protected since(iso: string): string {
    return formatSince(iso, this.now());
  }
}
