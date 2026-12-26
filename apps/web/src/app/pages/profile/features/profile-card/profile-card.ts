import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import type { PublicProfile } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { monthOf } from '../../../../core/dates/month-of';
import { DEFAULT_BANNER } from '../../../../core/profiles/default-images';
import { Avatar } from '../../../../ui/avatar/avatar';
import { RankBadge } from '../../../../ui/rank-badge/rank-badge';

@Component({
  selector: 'app-profile-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Avatar, RankBadge],
  host: { '[class]': 'styles.root' },
  template: `
    <img [src]="profile().bannerUrl ?? defaultBanner" alt="" [class]="styles.banner" />
    <div [class]="styles.body">
      <app-avatar [url]="profile().avatarUrl" size="md" />
      <div [class]="styles.text">
        <span [class]="styles.name">
          {{ profile().username }}
          @if (profile().ranked; as standing) {
            @if (!standing.unranked) {
              <app-rank-badge [rank]="standing.rank" size="md" />
            }
          }
        </span>
        <span [class]="styles.joined">Joined {{ joined() }}</span>
      </div>
    </div>
  `,
})
export class ProfileCard {
  readonly profile = input.required<PublicProfile>();

  protected readonly defaultBanner = DEFAULT_BANNER;

  protected readonly joined = computed(() => monthOf(this.profile().joinedAt));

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
    text: css({ display: 'flex', flexDir: 'column', gap: 'field', minW: '0' }),
    name: css({ display: 'flex', alignItems: 'center', gap: 'field', textStyle: 'heading.sub' }),
    joined: css({ textStyle: 'body.small', layerStyle: 'muted' }),
  };
}
