import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import type { RankedStanding } from '@blubbio/shared';
import { css } from 'styled-system/css';

const elo = css.raw({
  display: 'inline-flex',
  alignItems: 'baseline',
  columnGap: '4',
  whiteSpace: 'nowrap',
  fontVariantNumeric: 'tabular-nums',
});

const LOOKS = {
  inline: { root: css(elo), deviation: '' },
  headline: {
    root: css(elo, { flexWrap: 'wrap' }),
    deviation: css({
      textStyle: 'galaxy.row',
      letterSpacing: 'normal',
      color: 'fg.muted',
    }),
  },
  small: {
    root: css(elo),
    deviation: css({ textStyle: 'galaxy.detail', letterSpacing: 'normal', color: 'fg.muted' }),
  },
  row: {
    root: css(elo, {
      flexDir: { base: 'column', _wide: 'row' },
      alignItems: { base: 'flex-end', _wide: 'baseline' },
    }),
    deviation: css({ textStyle: 'galaxy.detail', color: '[var(--quiet)]' }),
  },
} as const;

@Component({
  selector: 'app-elo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': 'styles().root' },
  template: `<span>{{ of().rating }}</span
    >{{ ' ' }}<span [class]="styles().deviation">±{{ of().deviation }}</span>`,
})
export class Elo {
  readonly of = input.required<Pick<RankedStanding, 'rating' | 'deviation'>>();
  readonly look = input<keyof typeof LOOKS>('inline');

  protected readonly styles = computed(() => LOOKS[this.look()]);
}
