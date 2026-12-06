import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { ModId } from '@blubbio/game';
import { MOD_NAMES, type SoloLeaderboard, type SoloMode } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { formatResult } from '../../core/game/format-result';
import { formatClock } from '../../core/game/format-time';
import { Avatar } from '../../ui/avatar/avatar';
import { FormButton } from '../../ui/form-button/form-button';
import { PlayerName } from '../player-name/player-name';
import { timeAgo } from '../../core/dates/time-ago';

const RESULT_HEADS: Readonly<Record<SoloMode, string>> = {
  sprint: 'Time',
  highscore: 'Points',
  survival: 'Survived',
};

// Columns some variants add: each run's mods, or where it started
export type LeaderboardExtra = 'mods' | 'headStart';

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
            <th scope="col" [class]="styles.numberHead">{{ resultHead() }}</th>
            <th scope="col" [class]="styles.numberHead">Shots/s</th>
            @if (withMods()) {
              <th scope="col" [class]="styles.modsHead">Mods</th>
            }
            @if (withStart()) {
              <th scope="col" [class]="styles.numberHead">Start</th>
            }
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
              <td [class]="styles.number">{{ result(entry.result) }}</td>
              <td [class]="styles.number">{{ entry.shotsPerSecond.toFixed(2) }}</td>
              @if (withMods()) {
                <td [class]="styles.mods">{{ modNames(entry.mods) }}</td>
              }
              @if (withStart()) {
                <td [class]="styles.number">{{ start(entry.headStart) }}</td>
              }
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
  readonly extras = input<readonly LeaderboardExtra[]>([]);

  protected readonly withMods = computed(() => this.extras().includes('mods'));
  protected readonly withStart = computed(() => this.extras().includes('headStart'));
  // Runs that started further along reached their time, not survived it.
  protected readonly resultHead = computed(() =>
    this.withStart() ? 'Reached' : RESULT_HEADS[this.mode()],
  );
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
    modsHead: css({
      py: '8',
      ps: 'stack',
      textAlign: 'start',
      textStyle: 'body.small',
      layerStyle: 'muted',
    }),
    mods: css({ py: '8', ps: 'stack', textStyle: 'body.small', layerStyle: 'muted' }),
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

  protected result(result: number): string {
    return formatResult(this.mode(), result);
  }

  protected start(headStart: number): string {
    return formatClock(headStart);
  }

  protected modNames(mods: readonly ModId[]): string {
    return mods.length === 0 ? 'None' : mods.map((mod) => MOD_NAMES[mod]).join(', ');
  }

  protected ago(iso: string): string {
    return timeAgo(iso, Date.now());
  }
}
