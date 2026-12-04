import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { css } from 'styled-system/css';
import { link, spinner } from 'styled-system/recipes';
import { PlayerName } from '../../components/player-name/player-name';
import { Screen } from '../../components/screen/screen';
import { AdminApiService } from '../../core/admin/admin-api.service';
import { clock, formatSince, liveResource } from '../../core/admin/live';
import { errorMessage } from '../../core/api/error-message';
import { MenuSound } from '../../core/audio/menu-sound';

@Component({
  selector: 'app-admin-sprints-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Screen, PlayerName, DatePipe, RouterLink, MenuSound],
  template: `
    <app-screen title="Running sprints" mode="sprint" back="/admin">
      @if (games.status() === 'loading') {
        <span [class]="loading" role="status" aria-label="Loading the sprints"></span>
      } @else if (games.error(); as error) {
        <p [class]="styles.muted">Couldn't load the sprints. {{ message(error) }}</p>
      } @else {
        <ul [class]="styles.list" aria-label="Running sprints">
          @for (game of sprints(); track game.player.id) {
            <li [class]="styles.item">
              <div [class]="styles.text">
                <app-player-name [username]="game.player.username" [class]="styles.name" />
                <span [class]="styles.muted">
                  {{ game.player.isGuest ? 'Guest' : 'Registered' }} · started
                  {{ game.startedAt | date: 'HH:mm:ss' }}
                </span>
              </div>
              <div [class]="styles.side">
                <span [class]="styles.time">{{ since(game.startedAt) }}</span>
                <a [routerLink]="['/spectate', game.player.id]" appMenuSound [class]="styles.watch">
                  Watch
                </a>
              </div>
            </li>
          } @empty {
            <li [class]="styles.muted">Nobody is playing a sprint right now.</li>
          }
        </ul>
      }
    </app-screen>
  `,
})
export class AdminSprintsPage {
  private readonly api = inject(AdminApiService);
  private readonly now = clock();
  protected readonly games = liveResource(() => this.api.runningGames());
  protected readonly sprints = computed(
    () => this.games.value()?.filter((game) => game.mode === 'sprint') ?? [],
  );
  protected readonly message = errorMessage;
  protected readonly loading = spinner();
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
    name: css({ textStyle: 'body.label' }),
    muted: css({ textStyle: 'body.small', layerStyle: 'muted' }),
    side: css({ display: 'flex', alignItems: 'center', gap: 'stack' }),
    time: css({ textStyle: 'body.default', fontVariantNumeric: 'tabular-nums' }),
    watch: link(),
  };

  protected since(iso: string): string {
    return formatSince(iso, this.now());
  }
}
