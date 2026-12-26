import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { isGuestName } from '@blubbio/shared';
import { css, cx } from 'styled-system/css';
import { link } from 'styled-system/recipes';
import { Avatar, type AvatarSize } from '../../ui/avatar/avatar';
import { ActiveGameService } from '../../core/game/active-game.service';
import { ProfileLink } from '../../core/profiles/profile-link';

@Component({
  selector: 'app-player-name',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Avatar, NgTemplateOutlet, ProfileLink],
  host: { '[class]': 'styles.root' },
  template: `
    <ng-template #face>
      @if (unlinked()) {
        <app-avatar [url]="avatarUrl()" [size]="pictureSize()" />
      } @else {
        <a [appProfileLink]="username()" tabindex="-1" aria-hidden="true" [class]="styles.face">
          <app-avatar [url]="avatarUrl()" [size]="pictureSize()" />
        </a>
      }
    </ng-template>
    <span [class]="styles.row">
      @if (picture() === 'start') {
        <ng-container [ngTemplateOutlet]="face" />
      }
      <span [class]="styles.lines">
        @if (unlinked()) {
          <span [class]="styles.unlinked">{{ username() }}</span>
        } @else {
          <a [appProfileLink]="username()" [class]="styles.link">{{ username() }}</a>
        }
        <ng-content />
      </span>
      @if (picture() === 'end') {
        <ng-container [ngTemplateOutlet]="face" />
      }
    </span>
  `,
})
export class PlayerName {
  readonly username = input.required<string>();
  readonly plain = input(false);
  readonly picture = input<'none' | 'start' | 'end'>('none');
  readonly pictureSize = input<AvatarSize>('sm');
  readonly avatarUrl = input<string | null>(null);

  private readonly activeGame = inject(ActiveGameService);
  protected readonly unlinked = computed(
    () => this.plain() || this.activeGame.playing() || isGuestName(this.username()),
  );

  protected readonly styles = {
    root: css({ display: 'inline-block' }),
    row: css({ display: 'inline-flex', alignItems: 'center', gap: 'field', maxW: 'full' }),
    lines: css({ display: 'flex', flexDir: 'column', minW: '0' }),
    unlinked: css({ truncate: true }),
    link: cx(link({ tone: 'name' }), css({ maxW: 'full', truncate: true, py: { _touch: '4' } })),
    face: css({ display: 'flex', flexShrink: '0' }),
  };
}
