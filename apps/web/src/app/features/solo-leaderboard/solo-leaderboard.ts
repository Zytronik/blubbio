import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import type { SoloMode } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { spinner } from 'styled-system/recipes';
import { errorMessage } from '../../core/api/error-message';
import { soloStandings } from '../../core/game/solo-standings';
import { LeaderboardTable } from '../leaderboard-table/leaderboard-table';
import { SeasonPicker } from '../../ui/season-picker/season-picker';
import { Tabs } from '../../ui/tabs/tabs';

@Component({
  selector: 'app-solo-leaderboard',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Tabs, LeaderboardTable, SeasonPicker],
  template: `
    <section [class]="styles.root" aria-labelledby="solo-leaderboard">
      <div [class]="styles.header">
        <h2 id="solo-leaderboard" [class]="styles.heading">Leaderboard</h2>
        @if (standings.allSeasons(); as all) {
          <app-season-picker
            [seasons]="all"
            [selected]="standings.shownSeason()"
            [pending]="standings.board.isLoading()"
            (selectedChange)="standings.season.set($event)"
          />
        }
      </div>
      <app-tabs
        label="Leaderboard"
        [tabs]="standings.scopes()"
        [pending]="standings.board.isLoading()"
        [(selected)]="standings.scope"
      />
      <div role="tabpanel" [attr.aria-labelledby]="'tab-' + standings.scope()">
        @if (standings.countryUnknown(); as hint) {
          <p [class]="styles.muted">{{ hint }}</p>
        } @else if (standings.seasons.error() || standings.board.error(); as error) {
          <p [class]="styles.muted" role="alert">
            The leaderboard couldn't load. {{ message(error) }}
          </p>
        } @else if (standings.board.isLoading() || standings.seasons.isLoading()) {
          <span [class]="loading" role="status" aria-label="Loading the leaderboard"></span>
        } @else if (standings.board.hasValue()) {
          <app-leaderboard-table
            [mode]="mode()"
            [board]="standings.board.value()"
            [empty]="standings.empty()"
          />
        }
      </div>
      @if (standings.onlyInThisBrowser(); as hint) {
        <p [class]="styles.muted">{{ hint }}</p>
      }
    </section>
  `,
})
export class SoloLeaderboard {
  readonly mode = input.required<SoloMode>();

  protected readonly standings = soloStandings(this.mode);
  protected readonly message = errorMessage;
  protected readonly loading = spinner();
  protected readonly styles = {
    root: css({ display: 'flex', flexDir: 'column', gap: 'stack' }),
    header: css({
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 'stack',
    }),
    heading: css({ textStyle: 'heading.sub' }),
    muted: css({ textStyle: 'body.default', layerStyle: 'muted' }),
  };
}
