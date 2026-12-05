import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import type { LiveSolo, SoloMode, SoloProgress } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { link, spinner } from 'styled-system/recipes';
import { GameStage } from '../../components/game-stage/game-stage';
import { PlayerName } from '../../components/player-name/player-name';
import { Screen } from '../../components/screen/screen';
import { MenuSound } from '../../core/audio/menu-sound';
import { GAME_NOT_LOADED, GameLoader } from '../../core/game/game-loader';
import { keepWatching } from '../../core/rooms/keep-watching';
import { ANSWER_TIMEOUT_MS, NO_ANSWER, SocketService } from '../../core/rooms/socket.service';
import { SoloWatcher } from './solo-watcher';

type Watch =
  | { status: 'joining' }
  | { status: 'failed'; error: string }
  | { status: 'watching'; player: string; mode: SoloMode; watcher: SoloWatcher };

@Component({
  selector: 'app-watch-solo-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [GameStage, PlayerName, Screen, RouterLink, MenuSound],
  template: `
    @let current = watch();
    @if (current.status === 'watching') {
      <app-game-stage [mode]="current.mode" [driver]="current.watcher">
        <div [class]="styles.watching">
          <span [class]="styles.muted">Watching</span>
          <app-player-name [username]="current.player" [class]="styles.player" />
          @if (ended()) {
            <span [class]="styles.muted" role="status">Stopped playing.</span>
          }
          <a [routerLink]="back()" appMenuSound="back" [class]="styles.back">Back</a>
        </div>
      </app-game-stage>
    } @else {
      <app-screen title="Watch" [mode]="mode() ?? 'menu'" [back]="back()">
        @if (current.status === 'failed') {
          <p [class]="styles.muted">{{ current.error }}</p>
        } @else {
          <span [class]="loading" role="status" aria-label="Joining the game"></span>
        }
      </app-screen>
    }
  `,
})
// A solo game played again as it goes: admins watch anyone's, players their friends'.
export class WatchSoloPage {
  // From the route: the admin page it was opened from; none from the channel
  readonly mode = input<SoloMode | null>(null);
  readonly playerId = input.required<string>();

  private readonly socket = inject(SocketService).socket;
  private readonly loader = inject(GameLoader);

  protected readonly watch = signal<Watch>({ status: 'joining' });
  protected readonly ended = signal(false);
  protected readonly back = computed(() => {
    const mode = this.mode();
    return mode ? `/admin/${mode}` : '/channel';
  });
  protected readonly loading = spinner();
  protected readonly styles = {
    watching: css({ display: 'flex', flexDir: 'column', gap: 'field' }),
    player: css({ textStyle: 'body.label' }),
    muted: css({ textStyle: 'body.small', layerStyle: 'muted' }),
    back: link(),
  };

  constructor() {
    const { socket } = this;
    const onRestart = (game: LiveSolo): void => {
      this.watcher()?.restart(game, performance.now());
      this.ended.set(false);
    };
    const onProgress = (progress: SoloProgress): void =>
      this.watcher()?.progress(progress, performance.now());
    const onEnd = (): void => this.ended.set(true);
    socket.on('watched:solo', onRestart);
    socket.on('watched:progress', onProgress);
    socket.on('watched:soloEnd', onEnd);
    inject(DestroyRef).onDestroy(() => {
      socket.off('watched:solo', onRestart);
      socket.off('watched:progress', onProgress);
      socket.off('watched:soloEnd', onEnd);
    });
    keepWatching(socket, () => void this.join());
  }

  private watcher(): SoloWatcher | null {
    const current = this.watch();
    return current.status === 'watching' ? current.watcher : null;
  }

  // Loaded first, so a game watched from its start shows its countdown.
  private async join(): Promise<void> {
    try {
      await this.loader.load();
    } catch {
      this.watch.set({ status: 'failed', error: GAME_NOT_LOADED });
      return;
    }
    try {
      const result = await this.socket
        .timeout(ANSWER_TIMEOUT_MS)
        .emitWithAck('watch:solo', this.playerId());
      if (!result.ok) {
        this.watch.set({ status: 'failed', error: result.error });
        return;
      }
      this.ended.set(false);
      this.watch.set({
        status: 'watching',
        player: result.game.player.username,
        mode: result.game.mode,
        watcher: new SoloWatcher(result.game, performance.now()),
      });
    } catch {
      this.watch.set({ status: 'failed', error: NO_ANSWER });
    }
  }
}
