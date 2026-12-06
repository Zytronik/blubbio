import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { RankedGame } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { Avatar } from '../../../../ui/avatar/avatar';
import { PlayerName } from '../../../../features/player-name/player-name';
import { timeAgo } from '../../../../core/dates/time-ago';
import { FormButton } from '../../../../ui/form-button/form-button';

// The player's latest ranked matches, each with its replay
@Component({
  selector: 'app-ranked-games',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, Avatar, PlayerName, FormButton],
  template: `
    @if (games().length === 0) {
      <p [class]="styles.muted">No ranked matches yet.</p>
    } @else {
      <ul [class]="styles.list">
        @for (game of games(); track game.gameId) {
          <li [class]="styles.game">
            <span [class]="game.won ? styles.won : styles.lost">
              {{ game.score[0] }}–{{ game.score[1] }}
            </span>
            <span [class]="styles.opponent">
              vs
              @if (game.opponent; as opponent) {
                <app-avatar [url]="opponent.avatarUrl" />
                <app-player-name [username]="opponent.username" />
              } @else {
                a deleted player
              }
            </span>
            <span [class]="game.change >= 0 ? styles.won : styles.lost">
              {{ game.change >= 0 ? '+' : '' }}{{ game.change }}
            </span>
            <span [class]="styles.muted">{{ ago(game.playedAt) }}</span>
            <a appButton size="sm" [routerLink]="['/replays', game.gameId]">Watch</a>
          </li>
        }
      </ul>
    }
  `,
})
export class RankedGames {
  readonly games = input.required<RankedGame[]>();

  protected ago(iso: string): string {
    return timeAgo(iso, Date.now());
  }

  protected readonly styles = {
    muted: css({ textStyle: 'body.small', layerStyle: 'muted' }),
    list: css({ display: 'flex', flexDir: 'column', gap: 'field' }),
    game: css({ display: 'flex', alignItems: 'center', gap: 'stack', textStyle: 'body.default' }),
    opponent: css({ display: 'flex', alignItems: 'center', gap: 'field', flex: '1', minW: '0' }),
    won: css({ textStyle: 'body.label', color: 'status.success' }),
    lost: css({ textStyle: 'body.label', color: 'status.error' }),
  };
}
