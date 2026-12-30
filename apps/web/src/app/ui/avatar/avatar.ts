import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { css } from 'styled-system/css';
import { DEFAULT_AVATAR } from '../../core/profiles/default-images';

export type AvatarSize = 'sm' | 'badge' | 'md' | 'planet';

const round = css.raw({ rounded: 'full', objectFit: 'cover' });

@Component({
  selector: 'app-avatar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': 'styles.root' },
  template: `<img [src]="src()" alt="" [class]="sizes[size()]" />`,
})
export class Avatar {
  readonly url = input<string | null>(null);
  readonly size = input<AvatarSize>('sm');

  protected readonly src = computed(() => this.url() ?? DEFAULT_AVATAR);
  protected readonly styles = { root: css({ flexShrink: '0', opacity: '[var(--picture, 1)]' }) };
  protected readonly sizes: Record<AvatarSize, string> = {
    sm: css(round, { w: 'avatarSm', h: 'avatarSm' }),
    badge: css(round, { w: 'avatarBadge', h: 'avatarBadge' }),
    md: css(round, { w: 'avatar', h: 'avatar' }),
    planet: css(round, { w: 'full', h: 'full' }),
  };
}
