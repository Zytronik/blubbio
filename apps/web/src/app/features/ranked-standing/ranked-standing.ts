import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { rankProgress, type RankedStanding as Standing } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { RankBadge } from '../../ui/rank-badge/rank-badge';

// A player's rank and rating, with how far they are from the ranks around it
@Component({
  selector: 'app-ranked-standing',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RankBadge],
  host: { '[class]': 'styles.root' },
  template: `
    @if (standing().unranked) {
      <div [class]="styles.top">
        <span [class]="styles.unranked">Unranked</span>
        <div [class]="styles.numbers">
          @if (standing().wasRanked) {
            <span [class]="styles.probably">
              Probably around <app-rank-badge [rank]="standing().rank" size="md" />
            </span>
          }
          <span [class]="styles.muted">
            Rating {{ standing().rating }} ±{{ standing().deviation }} · {{ record() }}
          </span>
        </div>
      </div>
      <p [class]="styles.muted">
        @if (standing().wasRanked) {
          You've been away a while: a few ranked matches give you your rank back.
        } @else {
          A few more ranked matches make your rating sure enough for a rank of your own.
        }
      </p>
    } @else {
      <div [class]="styles.top">
        <app-rank-badge [rank]="standing().rank" size="lg" />
        <div [class]="styles.numbers">
          <span [class]="styles.rating">
            {{ standing().rating }}
            <span [class]="styles.muted">±{{ standing().deviation }}</span>
          </span>
          <span>
            #{{ standing().globalPlace }} global
            @if (standing().nationalPlace !== null) {
              · #{{ standing().nationalPlace }} national
            }
          </span>
          <span [class]="styles.muted">{{ record() }}</span>
        </div>
      </div>
      <div [class]="styles.ladder">
        @if (standing().previous; as previous) {
          <app-rank-badge [rank]="previous.rank" />
        }
        <div
          [class]="styles.track"
          role="progressbar"
          aria-label="On the way to the next rank"
          [attr.aria-valuenow]="percent()"
          aria-valuemin="0"
          aria-valuemax="100"
        >
          <div [class]="styles.fill" [style.inline-size.%]="percent()"></div>
        </div>
        @if (standing().next; as next) {
          <app-rank-badge [rank]="next.rank" />
        }
      </div>
      <div [class]="styles.steps">
        <span>Down below {{ standing().rankAt }}</span>
        @if (standing().next; as next) {
          <span>Up at {{ next.at }}: {{ next.at - standing().rating }} to go</span>
        } @else {
          <span>The highest rank</span>
        }
      </div>
    }
  `,
})
export class RankedStanding {
  readonly standing = input.required<Standing>();

  protected readonly percent = computed(() => Math.round(rankProgress(this.standing()) * 100));
  protected readonly record = computed(() => {
    const { won, played } = this.standing();
    return `Won ${won} of ${played} ${played === 1 ? 'match' : 'matches'}`;
  });

  protected readonly styles = {
    root: css({
      display: 'flex',
      flexDir: 'column',
      gap: 'stack',
      p: 'stack',
      bg: 'bg.surface',
      rounded: 'md',
      shadow: 'raised',
    }),
    top: css({ display: 'flex', alignItems: 'center', gap: 'section' }),
    numbers: css({ display: 'flex', flexDir: 'column', gap: 'field', textStyle: 'body.default' }),
    rating: css({ textStyle: 'heading.screen' }),
    unranked: css({ textStyle: 'heading.screen', layerStyle: 'muted' }),
    probably: css({ display: 'flex', alignItems: 'center', gap: 'field' }),
    muted: css({ textStyle: 'body.small', layerStyle: 'muted' }),
    ladder: css({ display: 'flex', alignItems: 'center', gap: 'stack' }),
    track: css({ flex: '1', h: 'dot', bg: 'bg.canvas', rounded: 'full', overflow: 'hidden' }),
    fill: css({ h: 'full', bg: 'accent.default', rounded: 'full' }),
    steps: css({
      display: 'flex',
      justifyContent: 'space-between',
      gap: 'stack',
      textStyle: 'body.small',
      layerStyle: 'muted',
    }),
  };
}
