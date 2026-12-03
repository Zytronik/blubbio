import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import type { PublicProfile } from '@blubbio/shared';
import { css } from 'styled-system/css';

/** A registered player's banner, picture, name and join date. Kept plain until profiles grow. */
@Component({
  selector: 'app-profile-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': 'styles.root' },
  template: `
    @if (profile().bannerUrl; as banner) {
      <img [src]="banner" alt="" [class]="styles.banner" />
    }
    <div [class]="styles.body">
      @if (profile().avatarUrl; as avatar) {
        <img [src]="avatar" alt="" [class]="styles.avatar" />
      }
      <div [class]="styles.text">
        <span [class]="styles.name">{{ profile().username }}</span>
        <span [class]="styles.joined">Joined {{ joined() }}</span>
      </div>
    </div>
  `,
})
export class ProfileCard {
  readonly profile = input.required<PublicProfile>();

  protected readonly joined = computed(() =>
    new Date(this.profile().joinedAt).toLocaleDateString('en', { month: 'long', year: 'numeric' }),
  );

  protected readonly styles = {
    root: css({
      display: 'flex',
      flexDir: 'column',
      overflow: 'hidden',
      bg: 'bg.surface',
      rounded: 'md',
      shadow: 'raised',
    }),
    banner: css({ w: 'full', aspectRatio: 'banner', objectFit: 'cover' }),
    body: css({ display: 'flex', alignItems: 'center', gap: 'stack', p: 'stack' }),
    avatar: css({ w: 'avatar', h: 'avatar', rounded: 'full', objectFit: 'cover' }),
    text: css({ display: 'flex', flexDir: 'column', gap: 'field', minW: '0' }),
    name: css({ textStyle: 'heading.sub' }),
    joined: css({ textStyle: 'body.small', layerStyle: 'muted' }),
  };
}
