import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { SoloMode } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { listItem, spinner } from 'styled-system/recipes';
import { PlayerName } from '../../features/player-name/player-name';
import { Screen } from '../../ui/screen/screen';
import { AdminApiService } from '../../core/admin/admin-api.service';
import { formatSince, liveResource } from '../../core/api/live';
import { ticker } from '../../core/time/timers';
import { errorMessage } from '../../core/api/error-message';
import { ROLE_LABELS } from '../../core/auth/role-labels';
import { MenuSound } from '../../core/audio/menu-sound';
import { GAME_MODE_NAMES, VARIANT_NAMES } from '../../core/game/mode-names';
import { FormButton } from '../../ui/form-button/form-button';

@Component({
  selector: 'app-admin-solo-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Screen, PlayerName, DatePipe, RouterLink, MenuSound, FormButton],
  template: `
    <app-screen [title]="title()" [mode]="mode()" back="/admin">
      @if (games.status() === 'loading') {
        <span [class]="loading" role="status" aria-label="Loading the games"></span>
      } @else if (games.error(); as error) {
        <p [class]="styles.muted">Couldn't load the games. {{ message(error) }}</p>
      } @else {
        <ul [class]="styles.list" [attr.aria-label]="title()">
          @for (game of running(); track game.player.id) {
            <li [class]="styles.item">
              <div [class]="styles.text">
                <app-player-name [username]="game.player.username" [class]="styles.name" />
                <span [class]="styles.muted">
                  {{ roles[game.player.isGuest ? 'guest' : 'user'] }} ·
                  @if (game.variant !== 'standard') {
                    {{ variants[game.variant] }} ·
                  }
                  started
                  {{ game.startedAt | date: 'HH:mm:ss' }}
                </span>
              </div>
              <div [class]="styles.side">
                <span [class]="styles.time">{{ since(game.startedAt) }}</span>
                <a appButton size="sm" appMenuSound [routerLink]="game.player.id">Watch</a>
              </div>
            </li>
          } @empty {
            <li [class]="styles.muted">Nobody is playing {{ name() }} right now.</li>
          }
        </ul>
      }
    </app-screen>
  `,
})
// The running games of one solo mode
export class AdminSoloPage {
  // From the route
  readonly mode = input.required<SoloMode>();

  private readonly api = inject(AdminApiService);
  // Wall-clock time, for how long things have run
  private readonly now = ticker(1000, Date.now);
  protected readonly games = liveResource(() => this.api.runningGames());
  protected readonly running = computed(
    () => this.games.value()?.filter((game) => game.mode === this.mode()) ?? [],
  );
  protected readonly name = computed(() => GAME_MODE_NAMES[this.mode()].toLowerCase());
  protected readonly title = computed(() => `Running: ${GAME_MODE_NAMES[this.mode()]}`);
  protected readonly variants = VARIANT_NAMES;
  protected readonly roles = ROLE_LABELS;
  protected readonly message = errorMessage;
  protected readonly loading = spinner();
  protected readonly styles = {
    list: css({ display: 'flex', flexDir: 'column', gap: 'field' }),
    item: listItem(),
    text: css({ display: 'flex', flexDir: 'column', minW: '0' }),
    name: css({ textStyle: 'body.label' }),
    muted: css({ textStyle: 'body.small', layerStyle: 'muted' }),
    side: css({ display: 'flex', alignItems: 'center', gap: 'stack' }),
    time: css({ textStyle: 'body.default', fontVariantNumeric: 'tabular-nums' }),
  };

  protected since(iso: string): string {
    return formatSince(iso, this.now());
  }
}
