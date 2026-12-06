import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  resource,
} from '@angular/core';
import { Router, type UrlTree } from '@angular/router';
import { css } from 'styled-system/css';
import { spinner } from 'styled-system/recipes';
import { isRegistered, usernameKey } from '@blubbio/shared';
import { Screen } from '../../ui/screen/screen';
import { AuthStore } from '../../core/auth/auth.store';
import { errorMessage } from '../../core/api/error-message';
import { ReplayFileStore } from '../../core/replays/replay-file.store';
import { type LoadedReplay, ReplaysApiService } from '../../core/replays/replays-api.service';
import { ReplayView } from './features/replay-view/replay-view';

// /replays/:gameId for a kept game, /replays/file for one opened from a file
@Component({
  selector: 'app-replay-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Screen, ReplayView],
  template: `
    @if (shown(); as replay) {
      <!-- Made anew for another replay: a view plays the one it started with. Another seat is
        only another side of the same one, which the view switches to as it plays. -->
      @for (current of [replay]; track current.file) {
        <app-replay-view
          [replay]="current"
          [startRound]="startRound()"
          [startAt]="startAt()"
          [exit]="exit()"
        />
      }
    } @else {
      <app-screen title="Replay" [back]="exitUrl()">
        @if (stored.isLoading()) {
          <span [class]="loading" role="status" aria-label="Loading the replay"></span>
        } @else if (stored.error(); as error) {
          <p [class]="message">{{ errorText(error) }}</p>
        } @else {
          <p [class]="message">Drop a .bbr replay file anywhere on blubb.io to watch it.</p>
        }
      </app-screen>
    }
  `,
})
export class ReplayPage {
  // From the route: absent for a replay opened from a file
  readonly gameId = input<string>();
  // Seconds into the round, from a shared link
  readonly t = input<string>();
  // The round to start with, from 1
  readonly round = input<string>();
  // Whose board to watch, from a shared link; otherwise the game's own player
  readonly seat = input<string>();

  private readonly api = inject(ReplaysApiService);
  private readonly files = inject(ReplayFileStore);
  private readonly auth = inject(AuthStore);
  private readonly router = inject(Router);

  // Exit goes back to the page the replay was opened from. A file, a link from elsewhere or one
  // that went through the welcome page goes to the main menu.
  private readonly previous = this.router.currentNavigation()?.previousNavigation?.finalUrl ?? null;
  protected readonly exit = computed((): UrlTree => {
    const previous = this.previous;
    const first = previous?.root.children['primary']?.segments[0]?.path;
    const menu =
      !previous || this.gameId() === undefined || first === 'welcome' || first === 'replays';
    return menu ? this.router.parseUrl('/') : previous;
  });
  protected readonly exitUrl = computed(() => this.router.serializeUrl(this.exit()));

  protected readonly stored = resource({
    params: () => this.gameId(),
    loader: ({ params }) => this.api.replay(params),
  });
  protected readonly shown = computed((): LoadedReplay | null => {
    const loaded = this.loaded();
    if (!loaded) return null;
    const seat = Number(this.seat());
    const linked = Number.isSafeInteger(seat) && seat >= 0 && seat < loaded.file.players.length;
    return linked ? { ...loaded, seat } : loaded;
  });
  // A file is the same for every player: whoever played in it watches their own side.
  private readonly loaded = computed((): LoadedReplay | null => {
    if (this.gameId() !== undefined) return this.stored.hasValue() ? this.stored.value() : null;
    const file = this.files.opened();
    if (!file) return null;
    const user = this.auth.user();
    const own = user && isRegistered(user) ? usernameKey(user.username) : null;
    const seat = file.players.findIndex(
      (player) => player.registered && usernameKey(player.username) === own,
    );
    return { file, seat: Math.max(seat, 0), gameId: null };
  });
  // From 0
  protected readonly startRound = computed(() => {
    const round = Number(this.round());
    return Number.isSafeInteger(round) && round > 0 ? round - 1 : 0;
  });
  protected readonly startAt = computed(() => {
    const seconds = Number(this.t());
    return Number.isFinite(seconds) && seconds > 0 ? Math.round(seconds * 1000) : 0;
  });

  protected readonly loading = spinner();
  protected readonly message = css({ textStyle: 'body.default', layerStyle: 'muted' });
  protected readonly errorText = errorMessage;
}
