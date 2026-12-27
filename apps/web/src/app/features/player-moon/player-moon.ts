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
import { rankColor } from '../../core/ranked/rank-color';
import { Ball } from '../../ui/ball/ball';
import { RankStar } from '../rank-star/rank-star';

function ringWidth(large: boolean): string {
  return large ? '8' : '32';
}

@Component({
  selector: 'app-player-moon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Ball, RankStar],
  host: { '[class]': 'styles.root' },
  template: `
    @if (rank(); as rank) {
      @if (underText()) {
        <app-ball underText [class]="rankColor(rank)" />
      } @else {
        <app-rank-star [rank]="rank" />
      }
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

  private readonly ring = viewChild<ElementRef<SVGCircleElement>>('ring');

  protected readonly ringWidth = ringWidth;
  protected readonly rankColor = rankColor;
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
