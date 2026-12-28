import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  input,
} from '@angular/core';
import { rankOf, type RankId } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { RANK_LETTERS } from '../../core/ranked/rank-letters';
import { rankPlanet } from '../../core/ranked/rank-planets';

const LINE = 11;
const BORDER = 5;
const PLANET = 195;

const inText = css.raw({
  display: 'inline-block',
  w: '[1.7em]',
  h: '[1em]',
  verticalAlign: 'middle',
});

const middle = css.raw({
  display: 'grid',
  gridTemplateRows: '100%',
  placeItems: 'center',
  w: 'full',
  h: 'full',
});
const drawing = css.raw({ w: 'full', overflow: 'visible', pointerEvents: 'none' });

const SIZES = {
  sm: css(inText, { textStyle: 'heading.sub' }),
  lg: css(inText, { h: '[1.3em]', textStyle: 'heading.hero' }),
  inline: css(inText),
  full: css({ display: 'block', w: 'full', h: 'full' }),
} as const;

@Component({
  selector: 'app-rank-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span [class]="look()">
      <span [class]="ahead() ? styles.ahead : styles.reached">
        <svg viewBox="-32 -32 64 64" aria-hidden="true" [class]="drawn()">
          @if (part() !== 'letter') {
            <image
              [attr.href]="planet()"
              [attr.x]="-planetSize / 2"
              [attr.y]="-planetSize / 2"
              [attr.width]="planetSize"
              [attr.height]="planetSize"
            />
          }
          @if (part() !== 'planet') {
            <g [class]="styles.border">
              <path [attr.d]="letter().line" [attr.stroke-width]="line + 2 * border" />
              <circle
                [attr.cx]="letter().bubble.x"
                [attr.cy]="letter().bubble.y"
                [attr.r]="letter().bubble.r"
                [attr.stroke-width]="2 * border"
              />
            </g>
            <path [attr.d]="letter().line" [attr.stroke-width]="line" [class]="styles.line" />
            <circle
              [attr.cx]="letter().bubble.x"
              [attr.cy]="letter().bubble.y"
              [attr.r]="letter().bubble.r"
              [class]="styles.bubble"
            />
          }
        </svg>
        @if (part() !== 'planet') {
          <span [class]="styles.spoken">{{ spoken() }}</span>
        }
      </span>
    </span>
  `,
})
export class RankBadge {
  readonly rank = input.required<RankId>();
  readonly size = input<keyof typeof SIZES>('sm');
  readonly part = input<'both' | 'planet' | 'letter'>('both');
  readonly ahead = input(false, { transform: booleanAttribute });

  protected readonly line = LINE;
  protected readonly border = BORDER;
  protected readonly planetSize = PLANET;
  protected readonly letter = computed(() => RANK_LETTERS[this.rank()]);
  protected readonly planet = computed(() => rankPlanet(this.rank()));
  protected readonly spoken = computed(() => rankOf(this.rank()).spoken);
  protected readonly look = computed(() => SIZES[this.size()]);
  protected readonly drawn = computed(() => {
    if (this.part() === 'letter') return this.styles.letterAlone;
    return this.size() === 'full' ? this.styles.onPlanet : this.styles.inText;
  });

  protected readonly styles = {
    reached: css(middle),
    ahead: css(middle, { filter: '[grayscale(1)]', opacity: 'inactive' }),
    onPlanet: css(drawing, { h: '3/5' }),
    inText: css(drawing, { h: '[0.78em]' }),
    letterAlone: css(drawing, { h: 'full' }),
    border: css({
      fill: 'sky.ink',
      stroke: 'sky.ink',
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
    }),
    line: css({
      fill: 'none',
      stroke: 'sky.star',
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
    }),
    bubble: css({ fill: 'sky.star' }),
    spoken: css({ srOnly: true }),
  };
}
