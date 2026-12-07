import { ChangeDetectionStrategy, Component, computed, inject, resource } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SOLO_MODES } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { listItem } from 'styled-system/recipes';
import { GAME_MODE_NAMES } from '../../core/game/mode-names';
import { Screen } from '../../ui/screen/screen';
import { AdminApiService } from '../../core/admin/admin-api.service';
import { liveResource } from '../../core/api/live';
import { MenuSound } from '../../core/audio/menu-sound';
import { FormButton } from '../../ui/form-button/form-button';

@Component({
  selector: 'app-admin-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Screen, RouterLink, MenuSound, FormButton],
  template: `
    <app-screen title="Admin" back="/">
      <ul [class]="styles.list" aria-label="Admin sections">
        @for (mode of modes(); track mode.path) {
          <li [class]="styles.item">
            <div [class]="styles.text">
              <span [class]="styles.name">{{ mode.label }}</span>
              <span [class]="styles.meta">{{ mode.summary }}</span>
            </div>
            <a appButton size="sm" appMenuSound [routerLink]="mode.path">Open</a>
          </li>
        }
      </ul>
    </app-screen>
  `,
})
export class AdminPage {
  private readonly api = inject(AdminApiService);
  private readonly games = liveResource(() => this.api.runningGames());
  private readonly rooms = liveResource(() => this.api.rooms());
  private readonly users = resource({ loader: () => this.api.users({ search: '', page: 1 }) });

  protected readonly modes = computed(() => {
    const games = this.games.value();
    const rooms = this.rooms.value();
    const players = rooms?.reduce((sum, room) => sum + room.players.length, 0) ?? 0;
    const playing = rooms?.filter((room) => room.status === 'playing').length ?? 0;
    return [
      ...SOLO_MODES.map((mode) => ({
        label: GAME_MODE_NAMES[mode],
        path: `/admin/${mode}`,
        summary:
          games === undefined
            ? '…'
            : `${games.filter((game) => game.mode === mode).length} running`,
      })),
      {
        label: 'Ranked',
        path: '/admin/ranked',
        summary:
          rooms === undefined
            ? '…'
            : `${rooms.filter((room) => room.ranked && room.status === 'playing').length} running`,
      },
      {
        label: 'Rooms',
        path: '/admin/rooms',
        summary:
          rooms === undefined
            ? '…'
            : `${rooms.length} rooms · ${players} players · ${playing} playing`,
      },
      {
        label: 'Users',
        path: '/admin/users',
        summary: this.users.hasValue() ? `${this.users.value().total} accounts` : '…',
      },
      {
        label: 'Game settings',
        path: '/admin/settings',
        summary: 'Every mode and variant',
      },
    ];
  });

  protected readonly styles = {
    list: css({ display: 'flex', flexDir: 'column', gap: 'field' }),
    item: listItem(),
    text: css({ display: 'flex', flexDir: 'column', minW: '0' }),
    name: css({ textStyle: 'body.default', fontWeight: 'bold' }),
    meta: css({ textStyle: 'body.small', layerStyle: 'muted' }),
  };
}
