import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { Friend, PlayerActivity } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { listItem } from 'styled-system/recipes';
import { Avatar } from '../../../../ui/avatar/avatar';
import { PlayerName } from '../../../../features/player-name/player-name';
import { MenuSound } from '../../../../core/audio/menu-sound';
import { timeAgo } from '../../../../core/dates/time-ago';
import { GAME_MODE_NAMES } from '../../../../core/game/mode-names';
import { FormButton } from '../../../../ui/form-button/form-button';

function activityText(activity: PlayerActivity, now: number): string {
  switch (activity.kind) {
    case 'offline':
      return activity.lastOnline === null
        ? 'Offline'
        : `Last online ${timeAgo(activity.lastOnline, now)}`;
    case 'menus':
      return 'In the menus';
    case 'solo':
      return `Playing ${GAME_MODE_NAMES[activity.mode]}`;
    case 'room': {
      const room = activity.roomId === null ? 'the private room' : 'the room';
      return `${activity.playing ? 'Playing in' : 'In'} ${room} ${activity.roomName}`;
    }
  }
}

@Component({
  selector: 'app-friend-row',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Avatar, PlayerName, RouterLink, MenuSound, FormButton],
  host: { '[class]': 'styles.root' },
  template: `
    <div [class]="styles.who">
      <span
        [class]="online() ? styles.online : styles.offline"
        [attr.aria-label]="online() ? 'Online' : 'Offline'"
        role="img"
      ></span>
      <app-avatar [url]="friend().avatarUrl" />
      <div [class]="styles.text">
        <app-player-name [username]="friend().username" [class]="styles.name" />
        <span [class]="styles.activity">{{ activity() }}</span>
      </div>
    </div>
    @if (action(); as action) {
      <a appButton size="sm" appMenuSound [routerLink]="action.link">{{ action.label }}</a>
    }
  `,
})
export class FriendRow {
  readonly friend = input.required<Friend>();

  protected readonly online = computed(() => this.friend().activity.kind !== 'offline');
  protected readonly activity = computed(() => activityText(this.friend().activity, Date.now()));
  protected readonly action = computed(() => {
    const { id, activity } = this.friend();
    if (activity.kind === 'solo') return { label: 'Watch', link: ['/watch', id] };
    if (activity.kind === 'room' && activity.roomId !== null) {
      return { label: 'Join', link: ['/rooms', activity.roomId] };
    }
    return null;
  });
  protected readonly styles = {
    root: listItem(),
    who: css({ display: 'flex', alignItems: 'center', gap: 'field' }),
    online: css({ w: 'dot', h: 'dot', flexShrink: '0', rounded: 'full', bg: 'status.success' }),
    offline: css({ w: 'dot', h: 'dot', flexShrink: '0', rounded: 'full', bg: 'fg.subtle' }),
    text: css({ display: 'flex', flexDir: 'column' }),
    name: css({ textStyle: 'body.label' }),
    activity: css({ textStyle: 'body.small', layerStyle: 'muted' }),
  };
}
