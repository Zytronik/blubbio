import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  input,
} from '@angular/core';
import { rankOf, type RankId } from '@blubbio/shared';
import { css, cx } from 'styled-system/css';
import { rankColor } from '../../core/ranked/rank-color';
import { RANK_LETTERS } from '../../core/ranked/rank-letters';

const inText = css.raw({
  display: 'inline-block',
  w: '[1em]',
  h: '[1em]',
  verticalAlign: '[-0.14em]',
});

const SIZES = {
  sm: css(inText, { textStyle: 'heading.sub' }),
  lg: css(inText, { textStyle: 'heading.hero' }),
  inline: css(inText),
  full: css({ display: 'block', w: 'full', h: 'full' }),
} as const;

@Component({
  selector: 'app-rank-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg viewBox="-32 -32 64 64" aria-hidden="true" [class]="look()">
      <path [attr.d]="letter().line" stroke-width="11" [class]="styles.line" />
      <circle
        [attr.cx]="letter().bubble.x"
        [attr.cy]="letter().bubble.y"
        [attr.r]="letter().bubble.r"
        fill="currentColor"
      />
    </svg>
    <span [class]="styles.spoken">{{ spoken() }}</span>
  `,
})
export class RankBadge {
  readonly rank = input.required<RankId>();
  readonly size = input<keyof typeof SIZES>('sm');
  readonly onItsColor = input(false, { transform: booleanAttribute });

  protected readonly letter = computed(() => RANK_LETTERS[this.rank()]);
  protected readonly spoken = computed(() => rankOf(this.rank()).spoken);
  protected readonly look = computed(() =>
    cx(SIZES[this.size()], !this.onItsColor() && rankColor(this.rank())),
  );

  protected readonly styles = {
    line: css({
      fill: 'none',
      stroke: 'currentColor',
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
    }),
    spoken: css({ srOnly: true }),
  };
}
