import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { css } from 'styled-system/css';
import { DEFAULT_AVATAR } from '../../core/profiles/default-images';

export type AvatarSize = 'sm' | 'badge' | 'md';

const round = css.raw({ rounded: 'full', objectFit: 'cover', flexShrink: '0' });

@Component({
  selector: 'app-avatar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<img [src]="src()" alt="" [class]="styles[size()]" />`,
})
export class Avatar {
  readonly url = input<string | null>(null);
  readonly size = input<AvatarSize>('sm');

  protected readonly src = computed(() => this.url() ?? DEFAULT_AVATAR);
  protected readonly styles: Record<AvatarSize, string> = {
    sm: css(round, { w: 'avatarSm', h: 'avatarSm' }),
    badge: css(round, { w: 'avatarBadge', h: 'avatarBadge' }),
    md: css(round, { w: 'avatar', h: 'avatar' }),
  };
}
