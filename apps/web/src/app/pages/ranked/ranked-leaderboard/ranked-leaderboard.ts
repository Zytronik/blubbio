import { ChangeDetectionStrategy, Component, inject, input, resource, signal } from '@angular/core';
import { css } from 'styled-system/css';
import { spinner } from 'styled-system/recipes';
import { Avatar } from '../../../components/avatar/avatar';
import { PlayerName } from '../../../components/player-name/player-name';
import { RankBadge } from '../../../components/rank-badge/rank-badge';
import { type Tab, Tabs } from '../../../components/tabs/tabs';
import { toastLoadErrors } from '../../../core/api/toast-load-errors';
import { RankedApiService } from '../../../core/ranked/ranked-api.service';

const SCOPES: Tab[] = [
  { id: 'global', label: 'Global' },
  { id: 'national', label: 'National' },
];

@Component({
  selector: 'app-ranked-leaderboard',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Tabs, Avatar, PlayerName, RankBadge],
  host: { '[class]': 'styles.root' },
  template: `
    <app-tabs label="Leaderboard" [tabs]="scopes" [(selected)]="scope" />
    <div role="tabpanel" [attr.aria-labelledby]="'tab-' + scope()" [class]="styles.panel">
      @if (board.hasValue()) {
        @if (board.value().length === 0) {
          <p [class]="styles.muted">
            {{
              scope() === 'national'
                ? 'Nobody from your country is ranked yet.'
                : 'Nobody is ranked yet.'
            }}
          </p>
        } @else {
          <table [class]="styles.table">
            <thead>
              <tr>
                <th scope="col" [class]="styles.head">#</th>
                <th scope="col" [class]="styles.head">Player</th>
                <th scope="col" [class]="styles.head">Rank</th>
                <th scope="col" [class]="styles.numberHead">Rating</th>
                <th scope="col" [class]="styles.numberHead">Won</th>
              </tr>
            </thead>
            <tbody>
              @for (entry of board.value(); track entry.player.id) {
                <tr>
                  <td [class]="styles.cell">{{ entry.place }}</td>
                  <td [class]="styles.cell">
                    <span [class]="styles.player">
                      <app-avatar [url]="entry.player.avatarUrl" />
                      <app-player-name [username]="entry.player.username" />
                    </span>
                  </td>
                  <td [class]="styles.cell"><app-rank-badge [rank]="entry.rank" /></td>
                  <td [class]="styles.number">{{ entry.rating }}</td>
                  <td [class]="styles.number">{{ entry.won }}/{{ entry.played }}</td>
                </tr>
              }
            </tbody>
          </table>
        }
      } @else if (board.isLoading()) {
        <span [class]="loading" role="status" aria-label="Loading the leaderboard"></span>
      }
    </div>
  `,
})
export class RankedLeaderboard {
  // Changes when the player's own rating does, to load the board again
  readonly version = input(0);

  private readonly api = inject(RankedApiService);
  protected readonly scopes = SCOPES;
  protected readonly scope = signal<string>('global');
  protected readonly board = resource({
    params: () => ({
      scope: this.scope() === 'national' ? ('national' as const) : ('global' as const),
      version: this.version(),
    }),
    loader: ({ params }) => this.api.leaderboard(params.scope),
  });

  constructor() {
    toastLoadErrors(this.board, 'The leaderboard');
  }

  protected readonly loading = spinner();
  protected readonly styles = {
    root: css({ display: 'flex', flexDir: 'column', gap: 'stack' }),
    panel: css({ display: 'flex', flexDir: 'column' }),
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
    player: css({ display: 'flex', alignItems: 'center', gap: 'field' }),
  };
}
