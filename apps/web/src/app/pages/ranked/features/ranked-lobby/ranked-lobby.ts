import { ChangeDetectionStrategy, Component, inject, linkedSignal, resource } from '@angular/core';
import type { OwnRankedStanding, RankedResult, RankedStanding } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { loaded } from '../../../../core/api/loaded';
import { AuthStore } from '../../../../core/auth/auth.store';
import { Galaxy } from '../../../../core/galaxy/galaxy';
import { PAPER_CARD } from '../../../../core/galaxy/galaxy-page';
import { PlayDevice } from '../../../../core/game/play-device';
import { RankedApiService } from '../../../../core/ranked/ranked-api.service';
import { RankedStore } from '../../../../core/ranked/ranked.store';
import { ModeLobby } from '../../../../features/mode-lobby/mode-lobby';
import { PlayBlocked } from '../../../../ui/play-blocked/play-blocked';
import { TryAgain } from '../../../../ui/try-again/try-again';
import { MatchSearch } from '../../ui/match-search/match-search';
import { RankClimb } from '../rank-climb/rank-climb';
import { RankedLeaderboard } from '../ranked-leaderboard/ranked-leaderboard';
import { YourRank } from '../your-rank/your-rank';

@Component({
  selector: 'app-ranked-lobby',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatchSearch, ModeLobby, PlayBlocked, RankClimb, RankedLeaderboard, TryAgain, YourRank],
  template: `
    <app-mode-lobby mode="ranked">
      <div [class]="styles.words">
        @if (!auth.hasAccount()) {
          <p [class]="styles.hint">Make an account to play ranked and get a rank.</p>
        } @else if (shown(); as standing) {
          <app-your-rank [standing]="standing" [result]="ranked.result()" />
        } @else if (standing.error()) {
          <p role="alert" [class]="styles.hint">
            Your rank didn't load.
            <app-try-again [pending]="standing.isLoading()" (retry)="standing.reload()" />
          </p>
        } @else {
          <span [class]="styles.hidden" role="status" aria-label="Loading your rank"></span>
        }
      </div>
      <app-rank-climb [standing]="shown()" />
      @if (auth.hasAccount()) {
        @if (ranked.queued() || device.canPlay()) {
          <app-match-search [class]="styles.search" />
        } @else if (device.blocker(); as blocker) {
          <app-play-blocked [blocker]="blocker" [class]="styles.blocked" />
        }
      }
      <div data-paper [class]="styles.card">
        <app-ranked-leaderboard [version]="version()" [standing]="shown()" [class]="styles.board" />
      </div>
    </app-mode-lobby>
  `,
})
export class RankedLobby {
  protected readonly auth = inject(AuthStore);
  protected readonly device = inject(PlayDevice);
  protected readonly ranked = inject(RankedStore);
  private readonly api = inject(RankedApiService);

  protected readonly version = linkedSignal<RankedResult | null, number>({
    source: this.ranked.result,
    computation: (result, before) => (before?.value ?? 0) + (result ? 1 : 0),
  });
  protected readonly standing = resource({
    params: () => (this.auth.hasAccount() ? this.version() : undefined),
    loader: () => this.api.standing(),
  });
  protected readonly shown = linkedSignal<
    { fresh?: OwnRankedStanding; after?: RankedStanding },
    OwnRankedStanding | null
  >({
    source: () => ({ fresh: loaded(this.standing), after: this.ranked.result()?.after }),
    computation: ({ fresh, after }, before) =>
      fresh ?? (before?.value ? { ...before.value, ...after } : null),
  }).asReadonly();

  protected readonly styles = {
    words: css({
      pos: { _wide: 'absolute' },
      stageX: { _wide: 70 },
      stageY: { _wide: 220 },
      stagePt: { base: 190, _wide: 0 },
      stageW: { base: 250, _wide: 410 },
    }),
    hint: css({ textStyle: 'galaxy.lead', animationStyle: 'rise', after: 400 }),
    hidden: css({ srOnly: true }),
    search: css({
      pos: { _wide: 'absolute' },
      stageX: { _wide: 260 },
      stageY: { _wide: 668 },
      stagePt: { base: 30, _wide: 0 },
    }),
    blocked: css({
      pos: { _wide: 'absolute' },
      stageX: { _wide: 455 },
      stageY: { _wide: 660 },
      stageW: { _wide: 200 },
      textStyle: 'galaxy.intro',
      animationStyle: 'rise',
      after: 520,
    }),
    card: css(PAPER_CARD, {
      alignItems: 'stretch',
      stagePs: { base: 16, _wide: 27 },
      stagePe: { base: 16, _wide: 27 },
      stageX: { _wide: 760 },
      stageW: { _wide: 620 },
      insetBlockEnd: { _wide: 'leaderboardEnd' },
    }),
    board: css({ flex: '1', minH: '0' }),
  };

  constructor() {
    inject(Galaxy).showWhileOpen('ranked');
  }
}
