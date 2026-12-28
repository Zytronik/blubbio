import {
  ChangeDetectionStrategy,
  Component,
  type ElementRef,
  input,
  viewChild,
} from '@angular/core';
import type { RankId } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { glide } from '../../core/motion/glide';
import { RankBadge } from '../../ui/rank-badge/rank-badge';

function ringWidth(large: boolean): string {
  return large ? '8' : '32';
}

@Component({
  selector: 'app-player-moon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RankBadge],
  host: { '[class]': 'styles.root' },
  template: `
    @if (rank(); as rank) {
      <app-rank-badge
        size="full"
        [rank]="rank"
        [part]="underText() || !letter() ? 'planet' : 'both'"
      />
    } @else {
      <svg viewBox="0 0 100 100" aria-hidden="true" [class]="styles.ring">
        <circle #ring cx="50" cy="50" r="50" [attr.stroke-width]="ringWidth(underText())" />
      </svg>
    }
  `,
})
export class PlayerMoon {
  readonly rank = input.required<RankId | null>();
  readonly underText = input(false);
  readonly letter = input(true);

  private readonly ring = viewChild<ElementRef<SVGCircleElement>>('ring');

  protected readonly ringWidth = ringWidth;
  protected readonly styles = {
    root: css({ display: 'block', w: 'full', h: 'full' }),
    ring: css({
      display: 'block',
      w: 'full',
      h: 'full',
      rounded: 'full',
      overflow: 'hidden',
      fill: 'bg.canvas',
      stroke: 'sky.star',
    }),
  };

  changeSize(): void {
    const ring = this.ring()?.nativeElement;
    if (!ring) return;
    glide(ring, { strokeWidth: [!this.underText(), this.underText()].map(ringWidth) });
  }
}
