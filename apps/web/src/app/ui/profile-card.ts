import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import type { PublicProfile } from '@blubbio/shared';
import { css } from 'styled-system/css';

/** A registered player's banner, picture, name and join date. */
@Component({
  selector: 'app-profile-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': 'styles.root' },
  template: `
    @if (profile().bannerUrl; as banner) {
      <img [src]="banner" alt="" [class]="styles.banner" />
    } @else {
      <div [class]="styles.banner" aria-hidden="true"></div>
    }
    <div [class]="styles.body">
      @if (profile().avatarUrl; as avatar) {
        <img [src]="avatar" alt="" [class]="avatarClass()" />
      } @else {
        <span [class]="avatarClass()" aria-hidden="true">{{ initial() }}</span>
      }
      <div [class]="styles.text">
        <span [class]="nameClass()">{{ profile().username }}</span>
        <span [class]="styles.joined">Joined {{ joined() }}</span>
      </div>
    </div>
  `,
})
export class ProfileCard {
  readonly profile = input.required<PublicProfile>();
  /** `preview` on hovering a name, `page` on the profile page */
  readonly size = input<'preview' | 'page'>('preview');

  protected readonly initial = computed(() => this.profile().username.charAt(0).toUpperCase());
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
    banner: css({ w: 'full', aspectRatio: 'banner', objectFit: 'cover', bg: 'bg.raised' }),
    body: css({ display: 'flex', alignItems: 'center', gap: 'stack', p: 'stack' }),
    text: css({ display: 'flex', flexDir: 'column', minW: '0' }),
    joined: css({ textStyle: 'body.small', layerStyle: 'muted' }),
  };
  private readonly avatars = {
    preview: css({
      display: 'grid',
      placeItems: 'center',
      flexShrink: '0',
      w: 'avatarSm',
      h: 'avatarSm',
      rounded: 'full',
      objectFit: 'cover',
      bg: 'bg.raised',
      textStyle: 'heading.sub',
    }),
    page: css({
      display: 'grid',
      placeItems: 'center',
      flexShrink: '0',
      w: 'avatar',
      h: 'avatar',
      rounded: 'full',
      objectFit: 'cover',
      bg: 'bg.raised',
      textStyle: 'heading.screen',
    }),
  };
  private readonly names = {
    preview: css({ textStyle: 'heading.sub' }),
    page: css({ textStyle: 'heading.screen' }),
  };
  protected readonly avatarClass = computed(() => this.avatars[this.size()]);
  protected readonly nameClass = computed(() => this.names[this.size()]);
}
