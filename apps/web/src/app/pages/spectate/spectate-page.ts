import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  afterNextRender,
  inject,
  input,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import type { LiveGame, LiveGameProgress } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { link, spinner } from 'styled-system/recipes';
import { GameStage } from '../../components/game-stage/game-stage';
import { PlayerName } from '../../components/player-name/player-name';
import { Screen } from '../../components/screen/screen';
import { MenuSound } from '../../core/audio/menu-sound';
import { ANSWER_TIMEOUT_MS, SocketService } from '../../core/rooms/socket.service';
import { Spectator } from './spectator';

type Watch =
  | { status: 'joining' }
  | { status: 'failed'; error: string }
  | { status: 'watching'; player: string; spectator: Spectator };

// Spectators come from the admin's list for now.
const BACK = '/admin/sprint';

@Component({
  selector: 'app-spectate-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [GameStage, PlayerName, Screen, RouterLink, MenuSound],
  template: `
    @let current = watch();
    @switch (current.status) {
      @case ('joining') {
        <app-screen title="Spectate" mode="sprint" [back]="back">
          <span [class]="loading" role="status" aria-label="Joining the game"></span>
        </app-screen>
      }
      @case ('failed') {
        @if (current.status === 'failed') {
          <app-screen title="Spectate" mode="sprint" [back]="back">
            <p [class]="styles.muted">{{ current.error }}</p>
          </app-screen>
        }
      }
      @case ('watching') {
        @if (current.status === 'watching') {
          <app-game-stage [driver]="current.spectator">
            <div [class]="styles.watching">
              <span [class]="styles.muted">Watching</span>
              <app-player-name [username]="current.player" [class]="styles.player" />
              @if (ended()) {
                <span [class]="styles.muted" role="status">Stopped playing.</span>
              }
              <a [routerLink]="back" appMenuSound="back" [class]="styles.back">Back</a>
            </div>
          </app-game-stage>
        }
      }
    }
  `,
})
export class SpectatePage {
  readonly playerId = input.required<string>();

  private readonly socket = inject(SocketService).socket;

  protected readonly watch = signal<Watch>({ status: 'joining' });
  protected readonly ended = signal(false);
  protected readonly back = BACK;
  protected readonly loading = spinner();
  protected readonly styles = {
    watching: css({ display: 'flex', flexDir: 'column', gap: 'field' }),
    player: css({ textStyle: 'body.label' }),
    muted: css({ textStyle: 'body.small', layerStyle: 'muted' }),
    back: link(),
  };

  constructor() {
    const { socket } = this;
    const onGame = (game: LiveGame): void => {
      this.spectator()?.restart(game, performance.now());
      this.ended.set(false);
    };
    const onProgress = (progress: LiveGameProgress): void =>
      this.spectator()?.progress(progress, performance.now());
    const onEnd = (): void => this.ended.set(true);
    // A new connection isn't watching anything yet.
    const onConnect = (): void => void this.join();
    socket.on('spectate:game', onGame);
    socket.on('spectate:progress', onProgress);
    socket.on('spectate:end', onEnd);
    socket.on('connect', onConnect);
    if (socket.connected) afterNextRender(onConnect);
    inject(DestroyRef).onDestroy(() => {
      socket.off('spectate:game', onGame);
      socket.off('spectate:progress', onProgress);
      socket.off('spectate:end', onEnd);
      socket.off('connect', onConnect);
      socket.emit('game:unspectate');
    });
  }

  private spectator(): Spectator | null {
    const current = this.watch();
    return current.status === 'watching' ? current.spectator : null;
  }

  private async join(): Promise<void> {
    try {
      const result = await this.socket
        .timeout(ANSWER_TIMEOUT_MS)
        .emitWithAck('game:spectate', this.playerId());
      if (!result.ok) {
        this.watch.set({ status: 'failed', error: result.error });
        return;
      }
      this.ended.set(false);
      this.watch.set({
        status: 'watching',
        player: result.game.player.username,
        spectator: new Spectator(result.game, performance.now()),
      });
    } catch {
      this.watch.set({ status: 'failed', error: "The server didn't answer. Are you online?" });
    }
  }
}
