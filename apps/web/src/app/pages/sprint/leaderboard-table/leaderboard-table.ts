import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { SprintLeaderboard } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { formatGameTime } from '../../../core/game/format-time';
import { PlayerName } from '../../../components/player-name/player-name';
import { timeAgo } from './time-ago';
import { Avatar } from '../../../components/avatar/avatar';
import { FormButton } from '../../../components/form-button/form-button';

@Component({
  selector: 'app-leaderboard-table',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, PlayerName, DatePipe, Avatar, FormButton],
  template: `
    @if (board().entries.length === 0) {
      <p [class]="styles.muted">{{ empty() }}</p>
    } @else {
      <table [class]="styles.table">
        <thead>
          <tr>
            <th scope="col" [class]="styles.head">#</th>
            <th scope="col" [class]="styles.head">Player</th>
            <th scope="col" [class]="styles.numberHead">Time</th>
            <th scope="col" [class]="styles.numberHead">Shots/s</th>
            <th scope="col" [class]="styles.numberHead">When</th>
            <th scope="col"><span [class]="styles.hidden">Replay</span></th>
          </tr>
        </thead>
        <tbody>
          @for (entry of rows(); track $index) {
            <tr [class]="entry === board().you ? styles.you : undefined">
              <td [class]="styles.cell">{{ entry.rank }}</td>
              <td [class]="styles.cell">
                <span [class]="styles.player">
                  <app-avatar [url]="entry.avatarUrl" />
                  <app-player-name [username]="entry.username" />
                </span>
              </td>
              <td [class]="styles.number">{{ time(entry.time) }}</td>
              <td [class]="styles.number">{{ entry.shotsPerSecond.toFixed(2) }}</td>
              <td [class]="styles.when" [title]="entry.achievedAt | date: 'medium'">
                {{ ago(entry.achievedAt) }}
              </td>
              <td [class]="styles.replay">
                @if (entry.replayGameId; as gameId) {
                  <a appButton size="sm" [routerLink]="['/replays', gameId]">Watch</a>
                } @else {
                  <span [class]="styles.noReplay">No replay</span>
                }
              </td>
            </tr>
          }
        </tbody>
      </table>
    }
  `,
})
export class LeaderboardTable {
  readonly board = input.required<SprintLeaderboard>();
  readonly empty = input.required<string>();

  protected readonly time = formatGameTime;
  protected readonly rows = computed(() => {
    const { entries, you } = this.board();
    return you ? [...entries, you] : entries;
  });

  protected readonly styles = {
    muted: css({ textStyle: 'body.default', layerStyle: 'muted' }),
    table: css({ w: 'full', borderCollapse: 'collapse' }),
    head: css({ py: '8', textAlign: 'start', textStyle: 'body.small', layerStyle: 'muted' }),
    numberHead: css({ py: '8', textAlign: 'end', textStyle: 'body.small', layerStyle: 'muted' }),
    cell: css({ py: '8', textStyle: 'body.default' }),
    player: css({ display: 'flex', alignItems: 'center', gap: 'field' }),
    when: css({ py: '8', textAlign: 'end', textStyle: 'body.small', layerStyle: 'muted' }),
    hidden: css({ srOnly: true }),
    replay: css({ py: '8', ps: 'stack', textAlign: 'end' }),
    noReplay: css({ textStyle: 'body.small', layerStyle: 'muted', whiteSpace: 'nowrap' }),
    number: css({
      py: '8',
      textAlign: 'end',
      textStyle: 'body.default',
      fontVariantNumeric: 'tabular-nums',
    }),
    you: css({
      borderBlockStartWidth: 'thin',
      borderBlockStartStyle: 'solid',
      borderColor: 'border.subtle',
    }),
  };

  protected ago(iso: string): string {
    return timeAgo(iso, Date.now());
  }
}
