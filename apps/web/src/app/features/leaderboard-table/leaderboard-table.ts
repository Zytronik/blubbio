import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { type SoloLeaderboard, type SoloMode } from '@blubbio/shared';
import { css, cx } from 'styled-system/css';
import { table as tableRecipe } from 'styled-system/recipes';
import { formatResult } from '../../core/game/format-result';
import { FormButton } from '../../ui/form-button/form-button';
import { PlayerName } from '../player-name/player-name';
import { timeAgo } from '../../core/dates/time-ago';

const TABLE = tableRecipe();
const ROOMY = css({ display: { base: 'none', sm: 'table-cell' } });

const RESULT_HEADS: Readonly<Record<SoloMode, string>> = {
  sprint: 'Time',
  highscore: 'Points',
  survival: 'Survived',
};

@Component({
  selector: 'app-leaderboard-table',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, PlayerName, DatePipe, FormButton],
  template: `
    @if (board().entries.length === 0) {
      <p [class]="styles.muted">{{ empty() }}</p>
    } @else {
      <table [class]="styles.table">
        <thead>
          <tr>
            <th scope="col" [class]="styles.head">#</th>
            <th scope="col" [class]="styles.head">Player</th>
            <th scope="col" [class]="styles.numberHead">{{ resultHead() }}</th>
            <th scope="col" [class]="styles.detailHead">BPS</th>
            <th scope="col" [class]="styles.detailHead">When</th>
            <th scope="col"><span [class]="styles.hidden">Replay</span></th>
          </tr>
        </thead>
        <tbody>
          @for (entry of rows(); track $index) {
            <tr [class]="entry === board().you ? styles.you : undefined">
              <td [class]="styles.cell">{{ entry.rank }}</td>
              <td [class]="styles.cell">
                <span [class]="styles.player">
                  <app-player-name
                    [username]="entry.username"
                    [avatarUrl]="entry.avatarUrl"
                    picture="start"
                  />
                </span>
              </td>
              <td [class]="styles.number">{{ result(entry.result) }}</td>
              <td [class]="styles.detail">{{ entry.shotsPerSecond.toFixed(2) }}</td>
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
  readonly mode = input.required<SoloMode>();
  readonly board = input.required<SoloLeaderboard>();
  readonly empty = input.required<string>();

  protected readonly resultHead = computed(() => RESULT_HEADS[this.mode()]);
  protected readonly rows = computed(() => {
    const { entries, you } = this.board();
    return you ? [...entries, you] : entries;
  });

  protected readonly styles = {
    muted: css({ textStyle: 'body.default', layerStyle: 'muted' }),
    table: TABLE.root,
    head: TABLE.head,
    numberHead: TABLE.numberHead,
    cell: TABLE.cell,
    player: css({ display: 'flex', alignItems: 'center', gap: 'field' }),
    detailHead: cx(TABLE.numberHead, ROOMY),
    detail: cx(TABLE.number, ROOMY),
    when: cx(
      css({ py: '8', textAlign: 'end', textStyle: 'body.small', layerStyle: 'muted' }),
      ROOMY,
    ),
    hidden: css({ srOnly: true }),
    replay: css({ py: '8', ps: { sm: 'stack' }, textAlign: 'end' }),
    noReplay: css({ textStyle: 'body.small', layerStyle: 'muted', whiteSpace: 'nowrap' }),
    number: TABLE.number,
    you: css({
      borderBlockStartWidth: 'thin',
      borderBlockStartStyle: 'solid',
      borderColor: 'border.subtle',
    }),
  };

  protected result(result: number): string {
    return formatResult(this.mode(), result);
  }

  protected ago(iso: string): string {
    return timeAgo(iso, Date.now());
  }
}
