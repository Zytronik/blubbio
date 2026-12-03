import { ChangeDetectionStrategy, Component, computed, inject, resource } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SOLO_MODES, type SoloMode } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { link } from 'styled-system/recipes';
import { Screen } from '../../components/screen/screen';
import { AdminApiService } from '../../core/admin/admin-api.service';
import { liveResource } from '../../core/admin/live';
import { MenuSound } from '../../core/audio/menu-sound';

const MODE_LABELS: Record<SoloMode, string> = { sprint: 'Sprint' };

@Component({
  selector: 'app-admin-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Screen, RouterLink, MenuSound],
  template: `
    <app-screen title="Admin" back="/">
      <ul [class]="styles.list" aria-label="Admin sections">
        @for (mode of modes(); track mode.path) {
          <li [class]="styles.item">
            <div [class]="styles.text">
              <span [class]="styles.name">{{ mode.label }}</span>
              <span [class]="styles.meta">{{ mode.summary }}</span>
            </div>
            <a [routerLink]="mode.path" appMenuSound [class]="styles.open">Open</a>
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
        label: MODE_LABELS[mode],
        path: `/admin/${mode}`,
        summary:
          games === undefined
            ? '…'
            : `${games.filter((game) => game.mode === mode).length} running`,
      })),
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
    ];
  });

  protected readonly styles = {
    list: css({ display: 'flex', flexDir: 'column', gap: 'field' }),
    item: css({
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 'stack',
      py: '12',
      px: '16',
      bg: 'bg.surface',
      rounded: 'md',
    }),
    text: css({ display: 'flex', flexDir: 'column', minW: '0' }),
    name: css({ textStyle: 'body.default', fontWeight: 'bold' }),
    meta: css({ textStyle: 'body.small', layerStyle: 'muted' }),
    open: link(),
  };
}
