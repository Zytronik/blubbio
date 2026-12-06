import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import type { RankedMatchFound } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { Avatar } from '../../../components/avatar/avatar';
import { RankBadge } from '../../../components/rank-badge/rank-badge';

// Who's up against whom, until the first round starts
@Component({
  selector: 'app-vs-screen',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Avatar, RankBadge],
  host: { '[class]': 'styles.root' },
  template: `
    <h1 [class]="styles.title">Match found</h1>
    <div [class]="styles.players">
      @for (player of found().players; track player.id; let first = $first) {
        @if (!first) {
          <span [class]="styles.versus" aria-hidden="true">VS</span>
        }
        <section [class]="styles.player" [attr.aria-label]="player.username">
          <app-avatar [url]="player.avatarUrl" size="md" />
          <span [class]="styles.name">{{ player.username }}</span>
          @if (player.standing.unranked) {
            <span [class]="styles.unranked">Unranked</span>
            @if (player.standing.wasRanked) {
              <span [class]="styles.probably">
                Probably around <app-rank-badge [rank]="player.standing.rank" size="md" />
              </span>
            }
          } @else {
            <app-rank-badge [rank]="player.standing.rank" size="lg" />
          }
          <span [class]="styles.rating">
            {{ player.standing.rating }}
            <span [class]="styles.muted">±{{ player.standing.deviation }}</span>
          </span>
          <span [class]="styles.muted">
            @if (player.standing.globalPlace !== null) {
              #{{ player.standing.globalPlace }} global
            }
          </span>
          <span [class]="styles.muted">{{ chances()[$index] }}% to win</span>
        </section>
      }
    </div>
    <p [class]="styles.muted" role="status">The first round starts in a moment.</p>
  `,
})
export class VsScreen {
  readonly found = input.required<RankedMatchFound>();

  protected readonly chances = computed(() => {
    const first = Math.round(this.found().firstWinChance * 100);
    return [first, 100 - first];
  });

  protected readonly styles = {
    root: css({
      display: 'flex',
      flexDir: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 'section',
      minH: 'screen',
      p: 'section',
    }),
    title: css({ textStyle: 'heading.screen', color: 'mode.ranked' }),
    players: css({ display: 'flex', alignItems: 'center', gap: 'section', flexWrap: 'wrap' }),
    player: css({ display: 'flex', flexDir: 'column', alignItems: 'center', gap: 'field' }),
    name: css({ textStyle: 'heading.sub' }),
    rating: css({ textStyle: 'body.label' }),
    unranked: css({ textStyle: 'heading.screen', layerStyle: 'muted' }),
    probably: css({ display: 'flex', alignItems: 'center', gap: 'field', textStyle: 'body.small' }),
    versus: css({ textStyle: 'heading.hero', layerStyle: 'muted' }),
    muted: css({ textStyle: 'body.small', layerStyle: 'muted' }),
  };
}
