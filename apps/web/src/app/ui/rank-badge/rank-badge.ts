import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { rankOf, type RankId } from '@blubbio/shared';
import { css, cx } from 'styled-system/css';

type RankBadgeSize = 'sm' | 'md' | 'lg' | 'inline';

const TIERS: Readonly<Record<string, string>> = {
  e: css({ color: 'rank.e' }),
  d: css({ color: 'rank.d' }),
  c: css({ color: 'rank.c' }),
  b: css({ color: 'rank.b' }),
  a: css({ color: 'rank.a' }),
  s: css({ color: 'rank.s' }),
  w: css({ color: 'rank.w' }),
  p: css({ color: 'rank.p' }),
};

const GLYPHS: Readonly<Record<'sm' | 'lg', string>> = {
  sm: css({ textStyle: 'heading.sub' }),
  lg: css({ textStyle: 'heading.hero' }),
};

@Component({
  selector: 'app-rank-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': 'styles.root', '[attr.title]': 'size() === "sm" ? info().name : null' },
  template: `
    @if (size() === 'sm' || size() === 'lg') {
      <span [class]="glyphClass()" aria-hidden="true">{{ info().glyph }}</span>
    }
    <span [class]="nameClass()">{{ info().name }}</span>
  `,
})
export class RankBadge {
  readonly rank = input.required<RankId>();
  readonly size = input<RankBadgeSize>('sm');

  protected readonly info = computed(() => rankOf(this.rank()));
  private readonly tier = computed(() => TIERS[this.info().name.charAt(0).toLowerCase()]);
  protected readonly glyphClass = computed(() =>
    cx(GLYPHS[this.size() === 'lg' ? 'lg' : 'sm'], this.tier()),
  );
  protected readonly nameClass = computed(() =>
    this.size() === 'sm'
      ? this.styles.srName
      : cx(this.size() !== 'inline' && this.styles.name, this.tier()),
  );

  protected readonly styles = {
    root: css({ display: 'inline-flex', flexDir: 'column', alignItems: 'center' }),
    name: css({ textStyle: 'body.label' }),
    srName: css({ srOnly: true }),
  };
}
