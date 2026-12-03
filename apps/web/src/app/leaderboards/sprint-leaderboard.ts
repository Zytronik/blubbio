import { ChangeDetectionStrategy, Component, inject, resource } from '@angular/core';
import { css } from 'styled-system/css';
import { spinner } from 'styled-system/recipes';
import { errorMessage } from '../core/error-message';
import { formatGameTime } from '../game/format-time';
import { GamesApiService } from '../game/games-api.service';
import { PlayerName } from '../profiles/player-name';

/** The fastest players' best sprints, and the player's own place below if it's further down. */
@Component({
  selector: 'app-sprint-leaderboard',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PlayerName],
  template: `
    <section [class]="styles.root" aria-labelledby="sprint-leaderboard">
      <h2 id="sprint-leaderboard" [class]="styles.heading">Leaderboard</h2>
      @if (board.isLoading()) {
        <span [class]="loading" role="status" aria-label="Loading the leaderboard"></span>
      } @else if (board.error(); as error) {
        <p [class]="styles.muted">{{ errorText(error) }}</p>
      } @else if (board.hasValue()) {
        @let current = board.value();
        @if (current.entries.length === 0) {
          <p [class]="styles.muted">No times yet. Be the first!</p>
        } @else {
          <table [class]="styles.table">
            <thead>
              <tr>
                <th scope="col" [class]="styles.head">#</th>
                <th scope="col" [class]="styles.head">Player</th>
                <th scope="col" [class]="styles.numberHead">Time</th>
                <th scope="col" [class]="styles.numberHead">Shots/s</th>
              </tr>
            </thead>
            <tbody>
              @for (entry of current.entries; track entry.rank) {
                <tr>
                  <td [class]="styles.cell">{{ entry.rank }}</td>
                  <td [class]="styles.cell"><app-player-name [username]="entry.username" /></td>
                  <td [class]="styles.number">{{ time(entry.time) }}</td>
                  <td [class]="styles.number">{{ entry.shotsPerSecond.toFixed(2) }}</td>
                </tr>
              }
              @if (current.you; as you) {
                <tr [class]="styles.you">
                  <td [class]="styles.cell">{{ you.rank }}</td>
                  <td [class]="styles.cell"><app-player-name [username]="you.username" /></td>
                  <td [class]="styles.number">{{ time(you.time) }}</td>
                  <td [class]="styles.number">{{ you.shotsPerSecond.toFixed(2) }}</td>
                </tr>
              }
            </tbody>
          </table>
        }
      }
    </section>
  `,
})
export class SprintLeaderboard {
  private readonly api = inject(GamesApiService);
  protected readonly board = resource({ loader: () => this.api.sprintLeaderboard() });
  protected readonly time = formatGameTime;
  protected readonly errorText = errorMessage;
  protected readonly loading = spinner();
  protected readonly styles = {
    root: css({ display: 'flex', flexDir: 'column', gap: 'stack' }),
    heading: css({ textStyle: 'heading.sub' }),
    muted: css({ textStyle: 'body.default', layerStyle: 'muted' }),
    table: css({ w: 'full', borderCollapse: 'collapse' }),
    head: css({ py: '8', textAlign: 'start', textStyle: 'body.small', layerStyle: 'muted' }),
    numberHead: css({ py: '8', textAlign: 'end', textStyle: 'body.small', layerStyle: 'muted' }),
    cell: css({ py: '8', textStyle: 'body.default' }),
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
}
