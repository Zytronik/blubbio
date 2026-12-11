import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  input,
  signal,
} from '@angular/core';
import { DevtoolsLink, matchGame } from '../../core/devtools/devtools-link';
import { Router } from '@angular/router';
import type { SeatedInput } from '@blubbio/game';
import type { MatchEnd, MatchSnapshot, MatchStart, MatchTick } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { spinner } from 'styled-system/recipes';
import { Screen } from '../../ui/screen/screen';
import { VersusView } from '../../features/versus-view/versus-view';
import { ClockService } from '../../core/rooms/clock.service';
import { MatchWatch } from '../../core/rooms/match-watch';
import { keepWatching } from '../../core/rooms/keep-watching';
import { NO_ANSWER, SocketService } from '../../core/rooms/socket.service';

type Watch =
  | { status: 'joining' }
  | { status: 'failed'; error: string }
  | { status: 'watching'; watch: MatchWatch; usernames: string[] };

const BACK = '/admin/rooms';

@Component({
  selector: 'app-admin-watch-match-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Screen, VersusView],
  template: `
    @let current = watch();
    @if (current.status === 'watching') {
      <app-versus-view
        [session]="current.watch"
        [end]="end()"
        [usernames]="current.usernames"
        (left)="leave()"
        (closed)="leave()"
      />
    } @else {
      <app-screen title="Watch" mode="rooms" [back]="back">
        @if (current.status === 'failed') {
          <p [class]="muted">{{ current.error }}</p>
        } @else {
          <span [class]="loading" role="status" aria-label="Joining the game"></span>
        }
      </app-screen>
    }
  `,
})
export class AdminWatchMatchPage {
  readonly roomId = input.required<string>();

  private readonly sockets = inject(SocketService);
  private readonly socket = this.sockets.socket;
  private readonly clock = inject(ClockService);
  private readonly router = inject(Router);

  protected readonly watch = signal<Watch>({ status: 'joining' });
  protected readonly end = signal<MatchEnd | null>(null);
  protected readonly back = BACK;
  protected readonly loading = spinner();
  protected readonly muted = css({ textStyle: 'body.small', layerStyle: 'muted' });

  constructor() {
    const { socket } = this;
    const onStart = (start: MatchStart, usernames: string[]): void =>
      this.show({ start, inputs: [] }, usernames);
    const onInput = (seated: SeatedInput): void => this.current()?.receiveInput(seated);
    const onTick = (tick: MatchTick): void => {
      if (this.current()?.receiveTick(tick)) void this.join();
    };
    const onEnd = (end: MatchEnd): void => {
      this.current()?.stop();
      this.end.set(end);
    };
    const stopSharing = inject(DevtoolsLink).share(() => {
      const current = this.watch();
      if (current.status !== 'watching') return null;
      return matchGame(this.roomId(), current.usernames, current.watch.state);
    });
    inject(DestroyRef).onDestroy(stopSharing);
    keepWatching(socket, () => void this.join(), {
      'watched:match': onStart,
      'watched:input': onInput,
      'watched:tick': onTick,
      'watched:matchEnd': onEnd,
    });
  }

  protected leave(): Promise<boolean> {
    return this.router.navigateByUrl(BACK);
  }

  private current(): MatchWatch | null {
    const current = this.watch();
    return current.status === 'watching' ? current.watch : null;
  }

  private show(snapshot: MatchSnapshot, usernames: string[]): void {
    this.end.set(null);
    this.watch.set({ status: 'watching', watch: new MatchWatch(snapshot), usernames });
    void this.clock.sync();
  }

  private async join(): Promise<void> {
    try {
      const result = await this.sockets.ask('watch:match', this.roomId());
      if (result.ok) this.show(result.snapshot, result.usernames);
      else if (this.end() === null) this.watch.set({ status: 'failed', error: result.error });
    } catch {
      this.watch.set({ status: 'failed', error: NO_ANSWER });
    }
  }
}
